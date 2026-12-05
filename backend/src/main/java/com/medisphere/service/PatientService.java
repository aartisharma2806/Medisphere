package com.medisphere.service;

import com.medisphere.dto.CompletePatientProfileDto;
import com.medisphere.dto.LinkWalkInPatientDto;
import com.medisphere.dto.PatientRegistrationRequestDto;
import com.medisphere.dto.PatientResponseDto;
import com.medisphere.dto.UpdatePatientDto;
import com.medisphere.entity.Patient;
import com.medisphere.entity.User;
import com.medisphere.entity.UserRole;
import com.medisphere.exception.ResourceNotFoundException;
import com.medisphere.repository.AppointmentRepository;
import com.medisphere.repository.ConsultationRepository;
import com.medisphere.repository.LabReportRepository;
import com.medisphere.repository.PatientRepository;
import com.medisphere.repository.PrescriptionRepository;
import com.medisphere.repository.UserRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.time.OffsetDateTime;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import java.util.stream.Collectors;

/**
 * Service managing Patient records, receptionist intake registration, duplicate prevention,
 * explicit walk-in linking, and permitted demographic updates.
 */
@Service
public class PatientService {

    private static final Logger log = LoggerFactory.getLogger(PatientService.class);

    private final PatientRepository patientRepository;
    private final UserRepository userRepository;
    private final AppointmentRepository appointmentRepository;
    private final ConsultationRepository consultationRepository;
    private final PrescriptionRepository prescriptionRepository;
    private final LabReportRepository labReportRepository;
    private final WalkInLinkingRateLimiter walkInLinkingRateLimiter;

    @Autowired
    public PatientService(
            PatientRepository patientRepository,
            UserRepository userRepository,
            AppointmentRepository appointmentRepository,
            ConsultationRepository consultationRepository,
            PrescriptionRepository prescriptionRepository,
            LabReportRepository labReportRepository,
            WalkInLinkingRateLimiter walkInLinkingRateLimiter) {
        this.patientRepository = patientRepository;
        this.userRepository = userRepository;
        this.appointmentRepository = appointmentRepository;
        this.consultationRepository = consultationRepository;
        this.prescriptionRepository = prescriptionRepository;
        this.labReportRepository = labReportRepository;
        this.walkInLinkingRateLimiter = walkInLinkingRateLimiter != null
                ? walkInLinkingRateLimiter
                : new WalkInLinkingRateLimiter();
    }

    public PatientService(PatientRepository patientRepository, UserRepository userRepository) {
        this(patientRepository, userRepository, null, null, null, null, new WalkInLinkingRateLimiter());
    }

    @Transactional(readOnly = true)
    public Patient getPatientByUserId(UUID userId) {
        return patientRepository.findByUserId(userId)
                .orElseThrow(() -> new ResourceNotFoundException("Patient", "userId", userId));
    }

    @Transactional(readOnly = true)
    public PatientResponseDto getPatientProfileByUserId(UUID userId) {
        Patient patient = getPatientByUserId(userId);
        return PatientResponseDto.fromEntity(patient);
    }

    /**
     * Retrieves or idempotently provisions a Patient profile for an authenticated Supabase user.
     * Does not auto-link unverified walk-in records; explicit verification via linkWalkInPatient is required.
     */
    @Transactional
    public PatientResponseDto getOrProvisionPatient(UUID supabaseUserId, String email, String firstName, String lastName) {
        String cleanEmail = (email != null && !email.trim().isBlank()) ? email.trim().toLowerCase() : null;

        // 1. Check if patient record already exists for this authenticated user ID (locked against concurrent creation)
        Optional<Patient> existingByUserId = patientRepository.findLockedByUserId(supabaseUserId);
        if (existingByUserId.isPresent()) {
            return PatientResponseDto.fromEntity(existingByUserId.get());
        }

        // 2. Ensure User profile exists for this authenticated Supabase user ID
        User user = userRepository.findById(supabaseUserId).orElse(null);
        if (user == null) {
            if (cleanEmail != null && userRepository.existsByEmail(cleanEmail)) {
                throw new IllegalStateException("An account with email '" + cleanEmail + "' is already registered under a different user ID.");
            }
            user = new User(
                    supabaseUserId,
                    cleanEmail != null ? cleanEmail : (supabaseUserId.toString().substring(0, 8) + "@patient.medisphere.local"),
                    UserRole.PATIENT,
                    (firstName != null && !firstName.isBlank()) ? firstName.trim() : "Patient",
                    (lastName != null && !lastName.isBlank()) ? lastName.trim() : ""
            );
            user.setIsActive(true);
            user.setCreatedAt(OffsetDateTime.now());
            user.setUpdatedAt(OffsetDateTime.now());
            user = userRepository.saveAndFlush(user);
        }

        // 3. Create Patient entity in public.patients
        Patient patient = new Patient();
        patient.setUser(user);
        patient.setPatientCode(generateUniquePatientCode());
        patient.setFirstName(user.getFirstName());
        patient.setLastName(user.getLastName());
        patient.setContactEmail(cleanEmail);
        patient.setDateOfBirth(LocalDate.of(2000, 1, 1));
        patient.setGender("Unspecified");
        patient = patientRepository.saveAndFlush(patient);
        log.info("Provisioned new patient record {} for user {}", patient.getPatientCode(), user.getId());

        return PatientResponseDto.fromEntity(patient);
    }

    /**
     * Links an unlinked walk-in patient record to an authenticated Supabase account after explicit verification.
     * Uses rate limiting, email verification checks, and deadlock-free pessimistic row locking.
     */
    @Transactional
    public PatientResponseDto linkWalkInPatient(UUID supabaseUserId, String authenticatedEmail, LinkWalkInPatientDto dto) {
        return linkWalkInPatient(supabaseUserId, authenticatedEmail, true, dto);
    }

    /**
     * Links an unlinked walk-in patient record to an authenticated Supabase account after explicit verification.
     * Safely replaces an untouched login stub patient record while preserving the walk-in patient UUID and history.
     */
    @Transactional
    public PatientResponseDto linkWalkInPatient(
            UUID supabaseUserId,
            String authenticatedEmail,
            boolean emailVerified,
            LinkWalkInPatientDto dto) {
        if (supabaseUserId == null) {
            throw new IllegalArgumentException("Authenticated user ID is required.");
        }
        String cleanEmail = (authenticatedEmail != null && !authenticatedEmail.trim().isBlank())
                ? authenticatedEmail.trim().toLowerCase()
                : null;
        if (cleanEmail == null) {
            throw new IllegalArgumentException("Verified account email is required to link a walk-in patient record.");
        }

        String cleanCode = dto.getPatientCode().trim().toUpperCase();
        walkInLinkingRateLimiter.checkAllowed(supabaseUserId, cleanCode);

        if (!emailVerified) {
            walkInLinkingRateLimiter.recordFailure(supabaseUserId, cleanCode);
            throw new IllegalArgumentException("Walk-in verification failed: account email address must be verified before linking.");
        }

        // 1. Lock the caller's User row first to establish a deadlock-free lock order (User -> WalkIn)
        Optional<User> lockedUserOpt = userRepository.findLockedById(supabaseUserId);
        Optional<Patient> existingByUserOpt = patientRepository.findLockedByUserId(supabaseUserId);
        if (existingByUserOpt.isPresent() && !isUntouchedLoginStub(existingByUserOpt.get())) {
            throw new IllegalStateException("Authenticated user account is already linked to patient " + existingByUserOpt.get().getPatientCode() + ".");
        }

        // 2. Lock walk-in patient row by patientCode
        Optional<Patient> walkInOpt = patientRepository.findLockedByPatientCode(cleanCode);
        if (walkInOpt.isEmpty()) {
            walkInLinkingRateLimiter.recordFailure(supabaseUserId, cleanCode);
            throw new IllegalArgumentException("Walk-in verification failed. Please double-check your patient code and personal details.");
        }
        Patient walkIn = walkInOpt.get();

        // 3. Explicit identity verification using generic error messages (preventing field or link-state oracles)
        String registeredEmail = walkIn.getEffectiveEmail();
        boolean emailMismatch = registeredEmail != null && !registeredEmail.isBlank()
                && !registeredEmail.trim().equalsIgnoreCase(cleanEmail);
        String expectedLastName = normalizeName(walkIn.getEffectiveLastName());
        String providedLastName = normalizeName(dto.getLastName());
        boolean lastNameMismatch = expectedLastName.isEmpty() || !expectedLastName.equals(providedLastName);

        String expectedPhone = normalizePhone(walkIn.getEffectivePhoneNumber());
        String providedPhone = normalizePhone(dto.getPhoneNumber());
        boolean phoneMismatch = expectedPhone.isEmpty() || !expectedPhone.equals(providedPhone);

        boolean dobMismatch = walkIn.getDateOfBirth() == null || !walkIn.getDateOfBirth().equals(dto.getDateOfBirth());

        if (emailMismatch || lastNameMismatch || phoneMismatch || dobMismatch) {
            walkInLinkingRateLimiter.recordFailure(supabaseUserId, cleanCode);
            throw new IllegalArgumentException("Walk-in verification failed. Please double-check your patient code and personal details.");
        }

        // 4. Only after identity verification passes, report conflict if already claimed
        if (walkIn.getUser() != null) {
            walkInLinkingRateLimiter.recordFailure(supabaseUserId, cleanCode);
            throw new IllegalStateException("This walk-in patient record is already linked to a user account.");
        }

        walkInLinkingRateLimiter.reset(supabaseUserId, cleanCode);

        // 5. Retire untouched auto-provisioned login stub so the original walk-in UUID and clinical history are preserved
        if (existingByUserOpt.isPresent()) {
            Patient stub = existingByUserOpt.get();
            patientRepository.delete(stub);
            patientRepository.flush();
            log.info("Retired untouched login stub patient {} before linking walk-in record {}", stub.getPatientCode(), cleanCode);
        }

        // 6. Resolve or create User profile for the authenticated Supabase user
        User authUser = lockedUserOpt.orElse(null);
        if (authUser == null) {
            if (userRepository.existsByEmail(cleanEmail)) {
                throw new IllegalStateException("An account with email '" + cleanEmail + "' is already registered under a different user ID.");
            }
            String first = walkIn.getFirstName() != null && !walkIn.getFirstName().isBlank() ? walkIn.getFirstName().trim() : "Patient";
            String last = walkIn.getLastName() != null ? walkIn.getLastName().trim() : "";
            authUser = new User(supabaseUserId, cleanEmail, UserRole.PATIENT, first, last);
            authUser.setPhoneNumber(walkIn.getPhoneNumber());
            authUser.setIsActive(true);
            authUser.setCreatedAt(OffsetDateTime.now());
            authUser.setUpdatedAt(OffsetDateTime.now());
            authUser = userRepository.saveAndFlush(authUser);
        } else {
            boolean userUpdated = false;
            if ((authUser.getFirstName() == null || authUser.getFirstName().isBlank() || "Patient".equalsIgnoreCase(authUser.getFirstName().trim()))
                    && walkIn.getFirstName() != null && !walkIn.getFirstName().isBlank()) {
                authUser.setFirstName(walkIn.getFirstName().trim());
                userUpdated = true;
            }
            if ((authUser.getLastName() == null || authUser.getLastName().isBlank())
                    && walkIn.getLastName() != null && !walkIn.getLastName().isBlank()) {
                authUser.setLastName(walkIn.getLastName().trim());
                userUpdated = true;
            }
            if ((authUser.getPhoneNumber() == null || authUser.getPhoneNumber().isBlank())
                    && walkIn.getPhoneNumber() != null && !walkIn.getPhoneNumber().isBlank()) {
                authUser.setPhoneNumber(walkIn.getPhoneNumber().trim());
                userUpdated = true;
            }
            if (userUpdated) {
                authUser.setUpdatedAt(OffsetDateTime.now());
                authUser = userRepository.saveAndFlush(authUser);
            }
        }

        if (walkIn.getContactEmail() == null || walkIn.getContactEmail().isBlank()) {
            walkIn.setContactEmail(cleanEmail);
        }
        walkIn.setUser(authUser);
        walkIn = patientRepository.saveAndFlush(walkIn);
        log.info("Verified and linked walk-in patient {} (id={}) to authenticated user {}", walkIn.getPatientCode(), walkIn.getId(), supabaseUserId);
        return PatientResponseDto.fromEntity(walkIn);
    }

    private boolean isUntouchedLoginStub(Patient existing) {
        if (existing == null) {
            return false;
        }
        boolean hasAppointments = appointmentRepository != null && appointmentRepository.countByPatientId(existing.getId()) > 0;
        boolean hasConsultations = consultationRepository != null && consultationRepository.countByPatientId(existing.getId()) > 0;
        boolean hasPrescriptions = prescriptionRepository != null && prescriptionRepository.countByPatientId(existing.getId()) > 0;
        boolean hasLabReports = labReportRepository != null && labReportRepository.countByPatientId(existing.getId()) > 0;
        if (hasAppointments || hasConsultations || hasPrescriptions || hasLabReports) {
            return false;
        }
        boolean placeholderGender = existing.getGender() == null
                || existing.getGender().isBlank()
                || "Unspecified".equalsIgnoreCase(existing.getGender().trim());
        boolean placeholderDob = existing.getDateOfBirth() == null
                || LocalDate.of(2000, 1, 1).equals(existing.getDateOfBirth());
        boolean noCompletedDemographics = (existing.getPhoneNumber() == null || existing.getPhoneNumber().isBlank())
                && (existing.getAddressLine() == null || existing.getAddressLine().isBlank())
                && (existing.getEmergencyContactPhone() == null || existing.getEmergencyContactPhone().isBlank())
                && (existing.getBloodGroup() == null || existing.getBloodGroup().isBlank());
        return placeholderGender && placeholderDob && noCompletedDemographics;
    }

    private String normalizeName(String name) {
        return name == null ? "" : name.trim().toLowerCase();
    }

    /**
     * Completes required demographic and emergency contact details for a Google-authenticated patient.
     */
    @Transactional
    public PatientResponseDto completePatientProfile(UUID supabaseUserId, String authenticatedEmail, CompletePatientProfileDto dto) {
        Patient patient = patientRepository.findByUserId(supabaseUserId).orElseGet(() -> {
            getOrProvisionPatient(supabaseUserId, authenticatedEmail, dto.getFirstName(), dto.getLastName());
            return patientRepository.findByUserId(supabaseUserId)
                    .orElseThrow(() -> new ResourceNotFoundException("Patient", "userId", supabaseUserId));
        });

        String cleanFirst = dto.getFirstName().trim();
        String cleanLast = dto.getLastName().trim();
        String cleanPhone = dto.getPhoneNumber().trim();

        // Update User profile fields
        if (patient.getUser() != null) {
            User user = patient.getUser();
            user.setFirstName(cleanFirst);
            user.setLastName(cleanLast);
            user.setPhoneNumber(cleanPhone);
            user.setUpdatedAt(OffsetDateTime.now());
            userRepository.save(user);
        }

        // Update Patient fields
        patient.setFirstName(cleanFirst);
        patient.setLastName(cleanLast);
        patient.setPhoneNumber(cleanPhone);
        patient.setDateOfBirth(dto.getDateOfBirth());
        patient.setGender(dto.getGender().trim());
        patient.setAddressLine(dto.getAddressLine().trim());
        patient.setEmergencyContactName(dto.getEmergencyContactName().trim());
        patient.setEmergencyContactPhone(dto.getEmergencyContactPhone().trim());
        if (dto.getBloodGroup() != null && !dto.getBloodGroup().isBlank()) {
            patient.setBloodGroup(dto.getBloodGroup().trim());
        }
        if (dto.getKnownAllergies() != null && !dto.getKnownAllergies().isBlank()) {
            patient.setKnownAllergies(dto.getKnownAllergies().trim());
        }

        patient = patientRepository.save(patient);
        log.info("Completed patient profile registration for code {}", patient.getPatientCode());
        return PatientResponseDto.fromEntity(patient);
    }

    /**
     * Checks for existing registered patients with matching email or phone number.
     */
    @Transactional(readOnly = true)
    public List<PatientResponseDto> checkDuplicates(String email, String phone) {
        String cleanEmail = (email != null && !email.trim().isBlank()) ? email.trim().toLowerCase() : null;
        String cleanPhone = (phone != null && !phone.trim().isBlank()) ? phone.trim() : null;

        if (cleanEmail == null && cleanPhone == null) {
            return List.of();
        }

        List<Patient> matches = patientRepository.findDuplicates(cleanEmail, cleanPhone);
        return matches.stream().map(PatientResponseDto::fromEntity).collect(Collectors.toList());
    }

    /**
     * Registers a walk-in patient record at the front desk without inserting a synthetic auth user row.
     */
    @Transactional
    public PatientResponseDto registerPatient(PatientRegistrationRequestDto dto) {
        String phone = dto.getPhoneNumber().trim();
        String email = (dto.getEmail() != null && !dto.getEmail().trim().isBlank())
                ? dto.getEmail().trim().toLowerCase()
                : null;

        // 1. Duplicate email validation across both linked accounts and unlinked walk-ins
        if (email != null && (userRepository.existsByEmail(email) || patientRepository.existsByContactEmailIgnoreCase(email))) {
            throw new IllegalArgumentException("A patient or user with email '" + email + "' is already registered in the system.");
        }

        // 2. Generate unique patient code (PAT-XXXXX)
        String patientCode = generateUniquePatientCode();

        // 3. Persist walk-in Patient entity with user = null
        Patient patient = new Patient();
        patient.setUser(null);
        patient.setPatientCode(patientCode);
        patient.setFirstName(dto.getFirstName().trim());
        patient.setLastName(dto.getLastName().trim());
        patient.setPhoneNumber(phone);
        patient.setContactEmail(email);
        patient.setDateOfBirth(dto.getDateOfBirth());
        patient.setGender(dto.getGender().trim());
        patient.setBloodGroup(dto.getBloodGroup() != null ? dto.getBloodGroup().trim() : null);
        patient.setAddressLine(dto.getAddressLine() != null ? dto.getAddressLine().trim() : null);
        patient.setEmergencyContactName(dto.getEmergencyContactName() != null ? dto.getEmergencyContactName().trim() : null);
        patient.setEmergencyContactPhone(dto.getEmergencyContactPhone() != null ? dto.getEmergencyContactPhone().trim() : null);
        patient.setKnownAllergies(dto.getKnownAllergies() != null ? dto.getKnownAllergies().trim() : null);

        patient = patientRepository.save(patient);
        log.info("Registered walk-in patient with code {} and ID {}", patientCode, patient.getId());

        return PatientResponseDto.fromEntity(patient);
    }

    /**
     * Searches patients by name, patient code, phone, or email.
     */
    @Transactional(readOnly = true)
    public List<PatientResponseDto> searchPatients(String query) {
        List<Patient> patients;
        if (query == null || query.trim().isBlank()) {
            patients = patientRepository.findAll();
        } else {
            patients = patientRepository.searchPatients(query.trim());
        }
        return patients.stream().map(PatientResponseDto::fromEntity).collect(Collectors.toList());
    }

    /**
     * Retrieves single patient by primary key ID.
     */
    @Transactional(readOnly = true)
    public PatientResponseDto getPatientById(UUID id) {
        Patient patient = patientRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Patient", "id", id));
        return PatientResponseDto.fromEntity(patient);
    }

    /**
     * Updates permitted demographic and contact information.
     * Strictly avoids modifying clinical prescriptions or notes.
     */
    @Transactional
    public PatientResponseDto updatePatientDemographics(UUID id, UpdatePatientDto dto) {
        Patient patient = patientRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Patient", "id", id));

        String cleanFirst = dto.getFirstName().trim();
        String cleanLast = dto.getLastName().trim();
        String cleanPhone = dto.getPhoneNumber().trim();
        String newEmail = (dto.getEmail() != null && !dto.getEmail().trim().isBlank())
                ? dto.getEmail().trim().toLowerCase()
                : null;

        if (newEmail != null) {
            String currentEffectiveEmail = patient.getEffectiveEmail();
            boolean emailChanged = currentEffectiveEmail == null || !newEmail.equalsIgnoreCase(currentEffectiveEmail);
            if (emailChanged) {
                UUID currentPatientId = patient.getId();
                boolean conflictWithUser = userRepository.existsByEmail(newEmail);
                boolean conflictWithOtherWalkIn = patientRepository.findLockedUnlinkedByContactEmail(newEmail).stream()
                        .anyMatch(other -> !other.getId().equals(currentPatientId));
                if (conflictWithUser || conflictWithOtherWalkIn) {
                    throw new IllegalArgumentException("Email '" + newEmail + "' is already in use by another account.");
                }
            }
        }

        // Synchronize linked User profile if present
        if (patient.getUser() != null) {
            User user = patient.getUser();
            user.setFirstName(cleanFirst);
            user.setLastName(cleanLast);
            if (newEmail != null) {
                user.setEmail(newEmail);
            }
            user.setPhoneNumber(cleanPhone);
            user.setUpdatedAt(OffsetDateTime.now());
            userRepository.save(user);
        }

        // Update Patient demographic and contact fields
        patient.setFirstName(cleanFirst);
        patient.setLastName(cleanLast);
        patient.setPhoneNumber(cleanPhone);
        if (newEmail != null) {
            patient.setContactEmail(newEmail);
        }
        patient.setDateOfBirth(dto.getDateOfBirth());
        patient.setGender(dto.getGender().trim());
        patient.setBloodGroup(dto.getBloodGroup() != null ? dto.getBloodGroup().trim() : null);
        patient.setAddressLine(dto.getAddressLine() != null ? dto.getAddressLine().trim() : null);
        patient.setEmergencyContactName(dto.getEmergencyContactName() != null ? dto.getEmergencyContactName().trim() : null);
        patient.setEmergencyContactPhone(dto.getEmergencyContactPhone() != null ? dto.getEmergencyContactPhone().trim() : null);
        patient.setKnownAllergies(dto.getKnownAllergies() != null ? dto.getKnownAllergies().trim() : null);

        patient = patientRepository.save(patient);
        log.info("Updated demographic info for patient code {}", patient.getPatientCode());

        return PatientResponseDto.fromEntity(patient);
    }

    private String normalizePhone(String phone) {
        if (phone == null) {
            return "";
        }
        return phone.replaceAll("[\\s()\\-+]", "").trim();
    }

    private synchronized String generateUniquePatientCode() {
        long count = patientRepository.count() + 1;
        String candidate = String.format("PAT-%05d", count);
        int safety = 0;
        while (patientRepository.existsByPatientCode(candidate) && safety < 1000) {
            count++;
            candidate = String.format("PAT-%05d", count);
            safety++;
        }
        return candidate;
    }
}
