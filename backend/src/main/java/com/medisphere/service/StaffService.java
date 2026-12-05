package com.medisphere.service;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.medisphere.dto.*;
import com.medisphere.entity.*;
import com.medisphere.exception.ResourceNotFoundException;
import com.medisphere.repository.DoctorRepository;
import com.medisphere.repository.PatientRepository;
import com.medisphere.repository.StaffRepository;
import com.medisphere.repository.UserRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.OffsetDateTime;
import java.time.Period;
import java.time.format.DateTimeParseException;
import java.util.*;
import java.util.concurrent.ConcurrentLinkedDeque;

/**
 * Service managing hospital staff provisioning, official login ID generation,
 * Supabase account creation, Resend email invitations, role authorization constraints,
 * and staff account lifecycle. Controlled by Receptionist / Operations administration.
 */
@Service
public class StaffService {

    private static final Logger log = LoggerFactory.getLogger(StaffService.class);

    private final StaffRepository staffRepository;
    private final UserRepository userRepository;
    private final DoctorRepository doctorRepository;
    private final PatientRepository patientRepository;
    private final ObjectMapper objectMapper;
    private final ResendEmailService resendEmailService;
    private final SupabaseAuthAdminClient supabaseAuthAdminClient;

    // In-memory thread-safe administrative audit log store
    private static final ConcurrentLinkedDeque<StaffAuditLogDto> AUDIT_LOGS = new ConcurrentLinkedDeque<>();
    private static final int MAX_AUDIT_LOG_SIZE = 500;

    public StaffService(
            StaffRepository staffRepository,
            UserRepository userRepository,
            DoctorRepository doctorRepository,
            ObjectMapper objectMapper) {
        this(
                staffRepository,
                userRepository,
                doctorRepository,
                null,
                objectMapper,
                new ResendEmailService(objectMapper),
                new SupabaseAuthAdminClient(objectMapper)
        );
    }

    public StaffService(
            StaffRepository staffRepository,
            UserRepository userRepository,
            DoctorRepository doctorRepository,
            ObjectMapper objectMapper,
            SupabaseAuthAdminClient supabaseAuthAdminClient) {
        this(
                staffRepository,
                userRepository,
                doctorRepository,
                null,
                objectMapper,
                new ResendEmailService(objectMapper),
                supabaseAuthAdminClient
        );
    }

    public StaffService(
            StaffRepository staffRepository,
            UserRepository userRepository,
            DoctorRepository doctorRepository,
            ObjectMapper objectMapper,
            ResendEmailService resendEmailService,
            SupabaseAuthAdminClient supabaseAuthAdminClient) {
        this(
                staffRepository,
                userRepository,
                doctorRepository,
                null,
                objectMapper,
                resendEmailService,
                supabaseAuthAdminClient
        );
    }

    @org.springframework.beans.factory.annotation.Autowired
    public StaffService(
            StaffRepository staffRepository,
            UserRepository userRepository,
            DoctorRepository doctorRepository,
            PatientRepository patientRepository,
            ObjectMapper objectMapper,
            ResendEmailService resendEmailService,
            SupabaseAuthAdminClient supabaseAuthAdminClient) {
        this.staffRepository = staffRepository;
        this.userRepository = userRepository;
        this.doctorRepository = doctorRepository;
        this.patientRepository = patientRepository;
        this.objectMapper = objectMapper;
        this.resendEmailService = resendEmailService;
        this.supabaseAuthAdminClient = supabaseAuthAdminClient;
    }

    /**
     * Retrieves filtered and searched staff members.
     */
    @Transactional(readOnly = true)
    public List<StaffResponseDto> getStaffList(String search, UserRole role, Boolean isActive, StaffInvitationStatus status) {
        String cleanSearch = (search != null && !search.trim().isBlank()) ? search.trim() : null;
        List<Staff> staffList = staffRepository.searchStaff(role, isActive, status, cleanSearch);
        return staffList.stream().map(StaffResponseDto::fromEntity).toList();
    }

    /**
     * Retrieves single staff member details by primary key ID.
     */
    @Transactional(readOnly = true)
    public StaffResponseDto getStaffById(UUID id) {
        Staff staff = staffRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Staff member not found with ID: " + id));
        return StaffResponseDto.fromEntity(staff);
    }

    /**
     * Previews the unique official MediSphere Login ID before form submission.
     */
    public Map<String, String> previewStaffLoginId(String firstName, String lastName, String roleStr) {
        UserRole role = validateAndParseRole(roleStr);
        String generatedId = generateStaffLoginId(firstName, lastName, role);
        return Map.of("officialLoginId", generatedId);
    }

    /**
     * Provisions a new hospital staff member.
     * Enforces:
     * 1. Only permitted operational staff roles: DOCTOR, RECEPTIONIST, LABORATORY_STAFF.
     * 2. Rejection of duplicate staff IDs, official login IDs, and personal emails.
     * 3. Server-side Supabase Auth account creation with official MediSphere Login ID.
     * 4. Generation of secure, time-limited password-setup link.
     * 5. Automated email invitation dispatch to personal email via Resend.
     * 6. Audit logging of staff provisioning action.
     */
    @Transactional
    public StaffResponseDto provisionStaff(CreateStaffRequestDto dto) {
        // 1. Validate role assignment (Strictly prohibit ADMIN or SUPER_ADMIN)
        UserRole assignedRole = validateAndParseRole(dto.getRole());

        // 1b. Validate calendar dates when provided
        validateOptionalDates(dto);

        // 2. Validate duplicate Staff ID
        String staffId = dto.getStaffId().trim().toUpperCase();
        if (staffRepository.existsByStaffId(staffId)) {
            throw new IllegalArgumentException("Staff ID '" + staffId + "' is already assigned to another staff member.");
        }

        // 3. Validate duplicate personal email in profiles and existing staff metadata
        String personalEmail = dto.getEmail().trim().toLowerCase();
        if (userRepository.findByEmail(personalEmail).isPresent() || hasExistingStaffWithPersonalEmail(personalEmail)) {
            throw new IllegalStateException("A user or staff member with email '" + personalEmail + "' already exists.");
        }

        // 4. Extract names
        String firstName = dto.getFirstName().trim();
        String lastName = dto.getLastName().trim();
        String fullName = dto.getFullName();

        // 5. Generate or validate unique Official MediSphere Login ID (firstname.lastname.role@medisphere.com)
        String officialLoginId = (dto.getOfficialLoginId() != null && !dto.getOfficialLoginId().trim().isBlank())
                ? dto.getOfficialLoginId().trim().toLowerCase()
                : generateStaffLoginId(firstName, lastName, assignedRole);

        if (staffRepository.existsByStaffLoginId(officialLoginId) || userRepository.existsByEmail(officialLoginId)) {
            officialLoginId = generateStaffLoginId(firstName, lastName, assignedRole);
        }

        // 5b. For doctors, pre-validate license number uniqueness before external Auth provisioning
        if (assignedRole == UserRole.DOCTOR) {
            String candidateLicense = resolveDoctorLicenseNumber(staffId, dto);
            if (doctorRepository.existsByLicenseNumber(candidateLicense)) {
                throw new IllegalArgumentException("Doctor license number '" + candidateLicense + "' is already assigned.");
            }
        }

        // 6. Provision real Supabase Auth user account & invitation link (fail closed; never fabricate a UUID)
        SupabaseAuthAdminClient.SupabaseInviteResult authResult = supabaseAuthAdminClient.createAndInviteStaffAccount(
                officialLoginId,
                firstName,
                lastName,
                assignedRole,
                staffId,
                dto.getDepartment().trim()
        );
        UUID userId = authResult.userId();
        if (userId == null) {
            throw new IllegalStateException("Supabase Auth provisioning did not return a valid user UUID.");
        }
        String invitationLink = authResult.actionLink();

        // 7. Persist User, Staff, and Doctor atomically; delete newly created Auth user if DB save fails
        User user;
        Staff staff;
        try {
            user = new User(userId, officialLoginId, assignedRole, firstName, lastName);
            if (dto.getPhoneNumber() != null && !dto.getPhoneNumber().isBlank()) {
                user.setPhoneNumber(dto.getPhoneNumber().trim());
            }
            user.setIsActive(true);
            user = userRepository.saveAndFlush(user);

            String structuredNotes = buildStructuredNotes(dto, personalEmail);

            staff = new Staff(user, staffId, dto.getDepartment().trim(), assignedRole);
            staff.setStaffLoginId(officialLoginId);
            staff.setNotes(structuredNotes);
            staff.setInvitationStatus(StaffInvitationStatus.PENDING_SETUP);
            staff.setInvitedAt(OffsetDateTime.now());
            staff.setIsActive(true);
            staff = staffRepository.saveAndFlush(staff);

            if (assignedRole == UserRole.DOCTOR) {
                provisionDoctorRecord(user, staffId, dto);
            }
        } catch (RuntimeException ex) {
            boolean cleanedUp = supabaseAuthAdminClient.deleteAuthUser(userId);
            if (!cleanedUp) {
                log.error("CRITICAL: Failed to rollback Supabase Auth user {} ({}) after local DB persistence error: {}",
                        userId, officialLoginId, ex.getMessage());
                recordAuditLog(
                        staffId,
                        fullName,
                        "AUTH_CLEANUP_FAILED",
                        String.format("Database persistence failed and compensating deletion of Supabase Auth user %s (%s) also failed. Manual cleanup required.",
                                userId, officialLoginId),
                        "System Compensating Transaction"
                );
                throw new IllegalStateException(
                        "Staff creation failed and compensating deletion of orphaned Supabase Auth user " + userId
                                + " (" + officialLoginId + ") also failed. Manual cleanup required. Cause: " + ex.getMessage(),
                        ex
                );
            }
            throw ex;
        }

        // 8. Dispatch Personalized Branded Invitation Email via Resend after local DB writes succeed
        ResendEmailService.EmailDispatchResult emailResult = resendEmailService.sendStaffInvitation(
                personalEmail,
                fullName,
                assignedRole.name(),
                dto.getDepartment(),
                officialLoginId,
                invitationLink
        );

        boolean inviteDispatched = emailResult.success();
        String deliveryNote = emailResult.deliveryNote();
        if (inviteDispatched) {
            staff.setInvitationStatus(StaffInvitationStatus.INVITED);
            staff = staffRepository.save(staff);
        }

        // 9. Record Administrative Audit Log
        recordAuditLog(
                staffId,
                fullName,
                "STAFF_CREATED",
                String.format("Provisioned %s staff with login ID %s. Invitation dispatched to %s.", assignedRole, officialLoginId, personalEmail),
                "Receptionist (Operations Desk)"
        );

        StaffResponseDto responseDto = StaffResponseDto.fromEntity(staff);
        responseDto.setInvitationDeliveryNote(deliveryNote);
        return responseDto;
    }

    /**
     * Resends an onboarding invitation email to a pending staff member.
     */
    @Transactional
    public StaffResponseDto resendInvitation(UUID staffId) {
        Staff staff = staffRepository.findById(staffId)
                .orElseThrow(() -> new ResourceNotFoundException("Staff member not found with ID: " + staffId));

        if (Boolean.FALSE.equals(staff.getIsActive())) {
            throw new IllegalStateException("Cannot resend invitation for a deactivated account. Please reactivate the account first.");
        }
        if (staff.getUser() == null) {
            throw new IllegalStateException("Staff member is missing a linked user account.");
        }

        StaffResponseDto staffDto = StaffResponseDto.fromEntity(staff);
        String personalEmail = staffDto.getPersonalEmail();
        String officialLoginId = staff.getStaffLoginId() != null ? staff.getStaffLoginId() : staff.getUser().getEmail();
        String fullName = staffDto.getFullName();

        String invitationLink = supabaseAuthAdminClient.generateResendActionLink(
                officialLoginId,
                staff.getUser().getFirstName(),
                staff.getUser().getLastName(),
                staff.getRole(),
                staff.getStaffId(),
                staff.getDepartment()
        );

        ResendEmailService.EmailDispatchResult result = resendEmailService.sendStaffInvitation(
                personalEmail,
                fullName,
                staff.getRole().name(),
                staff.getDepartment(),
                officialLoginId,
                invitationLink
        );

        staff.setInvitedAt(OffsetDateTime.now());
        if (result.success()) {
            staff.setInvitationStatus(StaffInvitationStatus.INVITED);
        }
        staff = staffRepository.save(staff);

        recordAuditLog(
                staff.getStaffId(),
                fullName,
                "INVITATION_RESENT",
                "Re-dispatched invitation to " + personalEmail + " (" + result.deliveryNote() + ")",
                "Receptionist (Operations Desk)"
        );

        StaffResponseDto response = StaffResponseDto.fromEntity(staff);
        response.setInvitationDeliveryNote(result.deliveryNote());
        return response;
    }

    /**
     * Resolves a staff member's login identifier (Official MediSphere Login ID, Staff ID, or Personal Email)
     * to their registered Supabase identity before client authentication.
     * Prevents login for deactivated accounts.
     */
    @Transactional(readOnly = true)
    public StaffIdentityResponseDto resolveStaffIdentity(String identifier) {
        if (identifier == null || identifier.trim().isBlank()) {
            throw new IllegalArgumentException("Official MediSphere Login ID, Staff ID, or registered Email is required.");
        }
        String trimmed = identifier.trim();

        // 1. Try finding by Staff Login ID (case-insensitive)
        Optional<Staff> staffOpt = staffRepository.findByStaffLoginIdIgnoreCase(trimmed);

        // 2. Try finding by Staff ID (e.g. DOC-1001)
        if (staffOpt.isEmpty()) {
            staffOpt = staffRepository.findByStaffIdIgnoreCase(trimmed);
        }

        // 3. Try finding by User Email, then unique Personal Email recorded in Staff notes
        if (staffOpt.isEmpty() && trimmed.contains("@")) {
            String normalizedEmail = trimmed.toLowerCase();
            Optional<User> userOpt = userRepository.findByEmail(normalizedEmail);
            if (userOpt.isPresent()) {
                staffOpt = staffRepository.findByUserId(userOpt.get().getId());
            }
            if (staffOpt.isEmpty()) {
                List<Staff> personalMatches = findStaffByPersonalEmail(normalizedEmail);
                if (personalMatches.size() == 1) {
                    staffOpt = Optional.of(personalMatches.get(0));
                } else if (personalMatches.size() > 1) {
                    throw new IllegalStateException("Multiple staff accounts match this personal email. Please sign in with your Staff ID or official @medisphere.com login ID.");
                }
            }
        }

        if (staffOpt.isEmpty()) {
            throw new ResourceNotFoundException("No staff account found matching '" + trimmed + "'. Please check your credentials or contact the front desk.");
        }

        Staff staff = staffOpt.get();
        if (Boolean.FALSE.equals(staff.getIsActive()) ||
                (staff.getUser() != null && Boolean.FALSE.equals(staff.getUser().getIsActive()))) {
            throw new IllegalStateException("This hospital staff account has been deactivated. Please contact administration.");
        }

        User user = staff.getUser();
        String authEmail = (user != null && user.getEmail() != null && !user.getEmail().isBlank())
                ? user.getEmail()
                : staff.getStaffLoginId();
        String fullName = user != null ? (user.getFirstName() + " " + user.getLastName()).trim() : staff.getStaffLoginId();

        return new StaffIdentityResponseDto(authEmail, staff.getStaffLoginId(), staff.getStaffId(), staff.getRole(), fullName, staff.getIsActive());
    }

    /**
     * Generates a unique, standardized MediSphere official staff login ID.
     * Format: firstname.lastname.role@medisphere.com
     * Suffix on collision: firstname.lastname.role02@medisphere.com
     */
    public String generateStaffLoginId(String firstName, String lastName, UserRole role) {
        String cleanFirst = (firstName != null ? firstName.trim().toLowerCase().replaceAll("[^a-z0-9]", "") : "staff");
        if (cleanFirst.isBlank()) cleanFirst = "staff";

        String cleanLast = (lastName != null ? lastName.trim().toLowerCase().replaceAll("[^a-z0-9]", "") : "");

        String roleSuffix = switch (role) {
            case DOCTOR -> "doctor";
            case RECEPTIONIST -> "receptionist";
            case LABORATORY_STAFF, LAB_STAFF -> "laboratory";
            default -> "staff";
        };

        String namePart = cleanLast.isBlank() ? cleanFirst : cleanFirst + "." + cleanLast;
        String baseId = namePart + "." + roleSuffix + "@medisphere.com";
        String candidate = baseId;
        int counter = 1;

        while (staffRepository.existsByStaffLoginId(candidate) || userRepository.existsByEmail(candidate)) {
            counter++;
            String suffix = String.format("%02d", counter);
            candidate = namePart + "." + roleSuffix + suffix + "@medisphere.com";
        }
        return candidate;
    }

    /**
     * Updates a staff member's account activation status.
     */
    @Transactional
    public StaffResponseDto updateStaffStatus(UUID staffId, Boolean isActive) {
        Staff staff = staffRepository.findById(staffId)
                .orElseThrow(() -> new ResourceNotFoundException("Staff member not found with ID: " + staffId));

        staff.setIsActive(isActive);
        staff.setUpdatedAt(OffsetDateTime.now());

        if (staff.getUser() != null) {
            staff.getUser().setIsActive(isActive);
            staff.getUser().setUpdatedAt(OffsetDateTime.now());
            userRepository.save(staff.getUser());

            doctorRepository.findByUserId(staff.getUser().getId()).ifPresent(doctor -> {
                doctor.setIsAvailable(Boolean.TRUE.equals(isActive));
                doctorRepository.save(doctor);
            });
        }

        staff = staffRepository.save(staff);

        String action = Boolean.TRUE.equals(isActive) ? "ACCOUNT_ACTIVATED" : "ACCOUNT_DEACTIVATED";
        recordAuditLog(
                staff.getStaffId(),
                staff.getUser() != null ? (staff.getUser().getFirstName() + " " + staff.getUser().getLastName()).trim() : staff.getStaffId(),
                action,
                "Account status toggled to isActive=" + isActive,
                "Receptionist (Operations Desk)"
        );

        log.info("Updated staff status for {} (ID: {}) to isActive={}", staff.getStaffId(), staff.getId(), isActive);
        return StaffResponseDto.fromEntity(staff);
    }

    /**
     * Updates details for an existing hospital staff member.
     */
    @Transactional
    public StaffResponseDto updateStaff(UUID staffId, UpdateStaffRequestDto dto) {
        Staff staff = staffRepository.findById(staffId)
                .orElseThrow(() -> new ResourceNotFoundException("Staff member not found with ID: " + staffId));

        User user = staff.getUser();
        if (user != null) {
            if (dto.getFullName() != null && !dto.getFullName().trim().isBlank()) {
                String[] nameParts = dto.getFullName().trim().split("\\s+", 2);
                user.setFirstName(nameParts[0]);
                user.setLastName(nameParts.length > 1 ? nameParts[1] : "");
            }
            if (dto.getPhoneNumber() != null) {
                user.setPhoneNumber(dto.getPhoneNumber().trim());
            }
            user.setUpdatedAt(OffsetDateTime.now());
        }

        if (dto.getDepartment() != null && !dto.getDepartment().trim().isBlank()) {
            staff.setDepartment(dto.getDepartment().trim());
        }

        UserRole oldRole = staff.getRole();
        boolean roleChanged = false;
        if (dto.getRole() != null && !dto.getRole().trim().isBlank()) {
            UserRole newRole = validateAndParseRole(dto.getRole());
            if (newRole != oldRole) {
                roleChanged = true;
                if (newRole != UserRole.DOCTOR && user != null) {
                    doctorRepository.findByUserId(user.getId()).ifPresent(existingDoctor -> {
                        existingDoctor.setIsAvailable(false);
                        doctorRepository.saveAndFlush(existingDoctor);
                        log.info("Marked Doctor record {} unavailable after role reassignment from {} to {}",
                                existingDoctor.getId(), oldRole, newRole);
                    });
                }
                if (newRole == UserRole.DOCTOR && user != null) {
                    Optional<Doctor> existingDocOpt = doctorRepository.findByUserId(user.getId());
                    if (existingDocOpt.isPresent()) {
                        Doctor existingDoctor = existingDocOpt.get();
                        existingDoctor.setIsAvailable(Boolean.TRUE.equals(staff.getIsActive()));
                        if (dto.getDepartment() != null && !dto.getDepartment().trim().isBlank()) {
                            existingDoctor.setSpecialization(dto.getDepartment().trim());
                        }
                        doctorRepository.saveAndFlush(existingDoctor);
                        log.info("Reactivated existing Doctor record {} for user {}", existingDoctor.getId(), user.getId());
                    } else {
                        String candidateLicense = staff.getStaffId();
                        if (doctorRepository.existsByLicenseNumber(candidateLicense)) {
                            throw new IllegalArgumentException(
                                    "Cannot promote staff member to DOCTOR: license number '" + candidateLicense + "' is already assigned.");
                        }
                        CreateStaffRequestDto createDto = new CreateStaffRequestDto();
                        createDto.setDepartment(staff.getDepartment());
                        provisionDoctorRecord(user, staff.getStaffId(), createDto);
                    }
                }
                staff.setRole(newRole);
                if (user != null) {
                    user.setRole(newRole);
                }
            }
        }

        if (dto.getNotes() != null) {
            staff.setNotes(dto.getNotes().trim());
        }

        staff.setUpdatedAt(OffsetDateTime.now());

        if (user != null) {
            userRepository.saveAndFlush(user);
        }
        staff = staffRepository.saveAndFlush(staff);

        boolean authSynced = false;
        if (user != null && roleChanged) {
            String loginIdentifier = staff.getStaffLoginId() != null ? staff.getStaffLoginId() : user.getEmail();
            authSynced = supabaseAuthAdminClient.syncStaffAppMetadata(
                    user.getId(), staff.getRole(), staff.getStaffId(), loginIdentifier, staff.getDepartment());
        }

        recordAuditLog(
                staff.getStaffId(),
                user != null ? (user.getFirstName() + " " + user.getLastName()).trim() : staff.getStaffId(),
                "STAFF_EDITED",
                "Updated staff profile and department metadata"
                        + (roleChanged ? " (role=" + staff.getRole() + ", authMetadataSynced=" + authSynced + ")" : ""),
                "Receptionist (Operations Desk)"
        );

        return StaffResponseDto.fromEntity(staff);
    }

    /**
     * Retrieves recent staff administration audit logs.
     */
    public List<StaffAuditLogDto> getAuditLogs() {
        return new ArrayList<>(AUDIT_LOGS);
    }

    /**
     * Aggregates hospital administrative statistics.
     */
    @Transactional(readOnly = true)
    public AdminDashboardStatsDto getDashboardStatistics() {
        long totalDoctors = staffRepository.countByRole(UserRole.DOCTOR);
        long totalReceptionists = staffRepository.countByRole(UserRole.RECEPTIONIST);
        long totalLabStaff = staffRepository.countByRole(UserRole.LABORATORY_STAFF) + staffRepository.countByRole(UserRole.LAB_STAFF);
        long totalPatients = patientRepository != null
                ? patientRepository.count()
                : userRepository.countByRole(UserRole.PATIENT);
        long activeStaff = staffRepository.countByIsActive(true);
        long inactiveStaff = staffRepository.countByIsActive(false);
        long totalStaff = staffRepository.count();
        long pendingInvites = staffRepository.countByInvitationStatus(StaffInvitationStatus.INVITED)
                + staffRepository.countByInvitationStatus(StaffInvitationStatus.PENDING_SETUP);

        List<Staff> recentStaffList = staffRepository.findTop10ByOrderByCreatedAtDesc();
        List<AdminDashboardStatsDto.RecentActivityDto> recentActivities = recentStaffList.stream()
                .map(s -> {
                    String action = Boolean.FALSE.equals(s.getIsActive())
                            ? "Account Deactivated"
                            : (s.getInvitationStatus() == StaffInvitationStatus.ACTIVE
                                    ? "Active Duty"
                                    : "Invitation Dispatched");
                    return new AdminDashboardStatsDto.RecentActivityDto(s, action);
                })
                .toList();

        return new AdminDashboardStatsDto(
                totalDoctors,
                totalReceptionists,
                totalLabStaff,
                totalPatients,
                activeStaff,
                inactiveStaff,
                totalStaff,
                pendingInvites,
                recentActivities
        );
    }

    /**
     * Retrieves all staff members with pending or dispatched invitations.
     */
    @Transactional(readOnly = true)
    public List<StaffResponseDto> getPendingInvitations() {
        List<Staff> invited = staffRepository.findByInvitationStatus(StaffInvitationStatus.INVITED);
        List<Staff> pending = staffRepository.findByInvitationStatus(StaffInvitationStatus.PENDING_SETUP);
        List<Staff> combined = new ArrayList<>(invited);
        combined.addAll(pending);
        return combined.stream().map(StaffResponseDto::fromEntity).toList();
    }

    // --- Helper Validation & Supabase Integration Methods ---

    private UserRole validateAndParseRole(String roleStr) {
        if (roleStr == null || roleStr.trim().isBlank()) {
            throw new IllegalArgumentException("Assigned role is required.");
        }

        String normalized = roleStr.trim().toUpperCase();

        if ("ADMIN".equals(normalized) || "SUPER_ADMIN".equals(normalized)) {
            throw new IllegalArgumentException("Creating administrator accounts via staff provisioning is prohibited.");
        }

        if ("PATIENT".equals(normalized)) {
            throw new IllegalArgumentException("Invalid staff role. Permitted staff roles are: DOCTOR, RECEPTIONIST, LABORATORY_STAFF.");
        }

        return switch (normalized) {
            case "DOCTOR" -> UserRole.DOCTOR;
            case "RECEPTIONIST" -> UserRole.RECEPTIONIST;
            case "LABORATORY_STAFF", "LAB_STAFF", "LABORATORY" -> UserRole.LABORATORY_STAFF;
            default -> throw new IllegalArgumentException("Unrecognized staff role: " + roleStr + ". Permitted roles: DOCTOR, RECEPTIONIST, LABORATORY_STAFF.");
        };
    }

    private String resolveDoctorLicenseNumber(String staffId, CreateStaffRequestDto dto) {
        return dto.getLicenseNumber() != null && !dto.getLicenseNumber().isBlank()
                ? dto.getLicenseNumber().trim()
                : staffId;
    }

    private void provisionDoctorRecord(User user, String staffId, CreateStaffRequestDto dto) {
        if (!doctorRepository.existsByUserId(user.getId())) {
            String candidateLicense = resolveDoctorLicenseNumber(staffId, dto);
            if (doctorRepository.existsByLicenseNumber(candidateLicense)) {
                throw new IllegalArgumentException("Doctor license number '" + candidateLicense + "' is already assigned.");
            }
            Doctor doctor = new Doctor();
            doctor.setUser(user);
            doctor.setLicenseNumber(candidateLicense);
            doctor.setSpecialization(dto.getSpecialization() != null && !dto.getSpecialization().isBlank() ? dto.getSpecialization().trim() : dto.getDepartment());
            doctor.setQualification(dto.getQualifications() != null && !dto.getQualifications().isBlank() ? dto.getQualifications().trim() : "Licensed Medical Practitioner");

            double fee = dto.getConsultationFee() != null && dto.getConsultationFee() > 0 ? dto.getConsultationFee() : 100.00;
            doctor.setConsultationFee(BigDecimal.valueOf(fee));
            doctor.setIsAvailable(true);
            doctor.setBiography("Doctor in " + dto.getDepartment() + (dto.getConsultationTimings() != null ? " • Hours: " + dto.getConsultationTimings() : ""));
            doctorRepository.saveAndFlush(doctor);
            log.info("Initialized clinical Doctor record for user {} with license {}", user.getId(), doctor.getLicenseNumber());
        }
    }

    private void validateOptionalDates(CreateStaffRequestDto dto) {
        if (dto.getDateOfBirth() != null && !dto.getDateOfBirth().isBlank()) {
            LocalDate dob = parseIsoDate(dto.getDateOfBirth(), "dateOfBirth", "Date of birth");
            LocalDate today = LocalDate.now();
            if (dob.isAfter(today)) {
                throw new IllegalArgumentException("Date of birth cannot be in the future.");
            }
            if (Period.between(dob, today).getYears() < 18) {
                throw new IllegalArgumentException("Staff member must be at least 18 years old.");
            }
        }
        if (dto.getJoiningDate() != null && !dto.getJoiningDate().isBlank()) {
            parseIsoDate(dto.getJoiningDate(), "joiningDate", "Joining date");
        }
    }

    private LocalDate parseIsoDate(String rawDate, String fieldName, String label) {
        try {
            return LocalDate.parse(rawDate.trim());
        } catch (DateTimeParseException ex) {
            throw new IllegalArgumentException(label + " (" + fieldName + ") must be a valid calendar date in YYYY-MM-DD format.");
        }
    }

    private boolean hasExistingStaffWithPersonalEmail(String personalEmail) {
        return !findStaffByPersonalEmail(personalEmail).isEmpty();
    }

    private List<Staff> findStaffByPersonalEmail(String personalEmail) {
        List<Staff> candidates = staffRepository.findByPersonalEmailInNotes(personalEmail);
        if (candidates == null || candidates.isEmpty()) {
            return List.of();
        }
        List<Staff> matches = new ArrayList<>();
        for (Staff existing : candidates) {
            String notes = existing.getNotes();
            if (notes == null) {
                continue;
            }
            for (String segment : notes.split("\\|")) {
                String trimmed = segment.trim();
                if (trimmed.regionMatches(true, 0, "Personal Email:", 0, "Personal Email:".length())) {
                    String storedEmail = trimmed.substring("Personal Email:".length()).trim().toLowerCase();
                    if (storedEmail.equals(personalEmail)) {
                        matches.add(existing);
                        break;
                    }
                }
            }
        }
        return matches;
    }

    private String buildStructuredNotes(CreateStaffRequestDto dto, String personalEmail) {
        StringBuilder sb = new StringBuilder();
        sb.append("Personal Email: ").append(personalEmail);
        if (dto.getSpecialization() != null && !dto.getSpecialization().isBlank()) {
            sb.append(" | Specialization: ").append(dto.getSpecialization().trim());
        }
        if (dto.getYearsOfExperience() != null) {
            sb.append(" | Experience: ").append(dto.getYearsOfExperience()).append(" yrs");
        }
        if (dto.getLicenseNumber() != null && !dto.getLicenseNumber().isBlank()) {
            sb.append(" | License: ").append(dto.getLicenseNumber().trim());
        }
        if (dto.getJoiningDate() != null && !dto.getJoiningDate().isBlank()) {
            sb.append(" | Joining: ").append(dto.getJoiningDate().trim());
        }
        if (dto.getConsultationTimings() != null && !dto.getConsultationTimings().isBlank()) {
            sb.append(" | OPD Hours: ").append(dto.getConsultationTimings().trim());
        }
        if (dto.getLabResponsibilities() != null && !dto.getLabResponsibilities().isBlank()) {
            sb.append(" | Lab Section: ").append(dto.getLabResponsibilities().trim());
        }
        if (dto.getWorkShift() != null && !dto.getWorkShift().isBlank()) {
            sb.append(" | Shift: ").append(dto.getWorkShift().trim());
        }
        if (dto.getNotes() != null && !dto.getNotes().isBlank()) {
            sb.append(" | Notes: ").append(dto.getNotes().trim());
        }
        String result = sb.toString();
        if (result.length() > 500) {
            return result.substring(0, 497) + "...";
        }
        return result;
    }

    private void recordAuditLog(String staffId, String staffName, String action, String details, String performedBy) {
        try {
            StaffAuditLogDto entry = new StaffAuditLogDto(staffId, staffName, action, details, performedBy);
            AUDIT_LOGS.addFirst(entry);
            while (AUDIT_LOGS.size() > MAX_AUDIT_LOG_SIZE) {
                AUDIT_LOGS.removeLast();
            }
        } catch (Exception e) {
            log.warn("Could not record audit log: {}", e.getMessage());
        }
    }
}
