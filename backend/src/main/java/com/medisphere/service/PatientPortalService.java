package com.medisphere.service;

import com.medisphere.dto.*;
import com.medisphere.entity.*;
import com.medisphere.exception.ResourceNotFoundException;
import com.medisphere.repository.*;
import com.medisphere.security.UserPrincipal;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.core.Authentication;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.time.LocalTime;
import java.time.OffsetDateTime;
import java.time.ZoneOffset;
import java.time.format.DateTimeFormatter;
import java.util.*;
import java.util.stream.Collectors;

/**
 * Service managing Patient Health Portal self-service operations:
 * - Real KPI dashboard statistics and activity timeline
 * - Doctor directory and public specialization lookup
 * - Real-time doctor slot discovery and working hours validation
 * - Patient self-service appointment booking with double-booking and conflict prevention
 * - Scoped personal appointment history
 */
@Service
public class PatientPortalService {

    private static final Logger log = LoggerFactory.getLogger(PatientPortalService.class);

    private final PatientRepository patientRepository;
    private final DoctorRepository doctorRepository;
    private final AppointmentRepository appointmentRepository;
    private final PrescriptionRepository prescriptionRepository;
    private final LabReportRepository labReportRepository;
    private final UserRepository userRepository;
    private final ConsultationRepository consultationRepository;
    private final PatientService patientService;
    private final StaffRepository staffRepository;

    private static final Set<String> PATIENT_MUTABLE_STATUSES = Set.of("SCHEDULED", "CONFIRMED");

    // Standard consultation working hours slots (30-minute intervals)
    private static final LocalTime[] STANDARD_SLOTS = {
            LocalTime.of(9, 0), LocalTime.of(9, 30),
            LocalTime.of(10, 0), LocalTime.of(10, 30),
            LocalTime.of(11, 0), LocalTime.of(11, 30),
            LocalTime.of(12, 0), LocalTime.of(12, 30),
            LocalTime.of(14, 0), LocalTime.of(14, 30),
            LocalTime.of(15, 0), LocalTime.of(15, 30),
            LocalTime.of(16, 0), LocalTime.of(16, 30)
    };

    private static final DateTimeFormatter SLOT_FORMATTER = DateTimeFormatter.ofPattern("hh:mm a", Locale.ENGLISH);

    public PatientPortalService(
            PatientRepository patientRepository,
            DoctorRepository doctorRepository,
            AppointmentRepository appointmentRepository,
            PrescriptionRepository prescriptionRepository,
            LabReportRepository labReportRepository,
            UserRepository userRepository,
            ConsultationRepository consultationRepository,
            PatientService patientService) {
        this(
                patientRepository,
                doctorRepository,
                appointmentRepository,
                prescriptionRepository,
                labReportRepository,
                userRepository,
                consultationRepository,
                patientService,
                null
        );
    }

    @org.springframework.beans.factory.annotation.Autowired
    public PatientPortalService(
            PatientRepository patientRepository,
            DoctorRepository doctorRepository,
            AppointmentRepository appointmentRepository,
            PrescriptionRepository prescriptionRepository,
            LabReportRepository labReportRepository,
            UserRepository userRepository,
            ConsultationRepository consultationRepository,
            PatientService patientService,
            StaffRepository staffRepository) {
        this.patientRepository = patientRepository;
        this.doctorRepository = doctorRepository;
        this.appointmentRepository = appointmentRepository;
        this.prescriptionRepository = prescriptionRepository;
        this.labReportRepository = labReportRepository;
        this.userRepository = userRepository;
        this.consultationRepository = consultationRepository;
        this.patientService = patientService;
        this.staffRepository = staffRepository;
    }

    /**
     * Pure read-only lookup of the verified Patient entity for the authenticated JWT principal.
     * Never performs implicit writes or self-invoked transactions.
     */
    private Optional<Patient> findAuthenticatedPatientOptional(Authentication authentication) {
        if (authentication == null || !authentication.isAuthenticated()) {
            throw new AccessDeniedException("Authentication required to access Patient Health Portal.");
        }

        UUID userId = UserPrincipal.getUserId(authentication);
        if (userId == null) {
            throw new AccessDeniedException("Invalid authentication principal: missing user ID.");
        }

        return patientRepository.findByUserId(userId);
    }

    /**
     * Explicit read-write patient resolution/provisioning helper for write endpoints only.
     */
    private Patient resolveOrProvisionPatientForWrite(Authentication authentication) {
        Optional<Patient> patientOpt = findAuthenticatedPatientOptional(authentication);
        if (patientOpt.isPresent()) {
            return patientOpt.get();
        }
        UUID userId = UserPrincipal.getUserId(authentication);
        String email = UserPrincipal.getEmail(authentication);
        patientService.getOrProvisionPatient(userId, email, null, null);
        return patientRepository.findByUserId(userId)
                .orElseThrow(() -> new ResourceNotFoundException("Patient profile not found for user: " + userId));
    }

    /**
     * Retrieves aggregated real database-derived dashboard statistics for the authenticated patient.
     */
    @Transactional(readOnly = true)
    public PatientDashboardDto getDashboard(Authentication authentication) {
        Optional<Patient> patientOpt = findAuthenticatedPatientOptional(authentication);
        if (patientOpt.isEmpty()) {
            String email = UserPrincipal.getEmail(authentication);
            return new PatientDashboardDto(
                    null,
                    null,
                    "Patient",
                    email != null ? email : "",
                    false,
                    0,
                    0,
                    0,
                    0,
                    null,
                    Collections.emptyList()
            );
        }
        Patient patient = patientOpt.get();
        UUID patientId = patient.getId();

        OffsetDateTime now = OffsetDateTime.now(ZoneOffset.UTC);

        // Fetch patient's appointments
        List<Appointment> allAppts = appointmentRepository.findByPatientIdOrderByScheduledStartTimeDesc(patientId);

        long upcomingAppointments = allAppts.stream()
                .filter(a -> !a.getScheduledStartTime().isBefore(now))
                .filter(a -> !"CANCELLED".equalsIgnoreCase(a.getStatus())
                        && !"COMPLETED".equalsIgnoreCase(a.getStatus())
                        && !"NO_SHOW".equalsIgnoreCase(a.getStatus()))
                .count();

        long completedAppointments = allAppts.stream()
                .filter(a -> "COMPLETED".equalsIgnoreCase(a.getStatus()))
                .count();

        // Next upcoming appointment
        Optional<Appointment> nextApptOpt = allAppts.stream()
                .filter(a -> !a.getScheduledStartTime().isBefore(now))
                .filter(a -> !"CANCELLED".equalsIgnoreCase(a.getStatus())
                        && !"COMPLETED".equalsIgnoreCase(a.getStatus())
                        && !"NO_SHOW".equalsIgnoreCase(a.getStatus()))
                .min(Comparator.comparing(Appointment::getScheduledStartTime));

        PatientDashboardDto.NextAppointmentDto nextDto = null;
        if (nextApptOpt.isPresent()) {
            Appointment n = nextApptOpt.get();
            String docName = "Doctor";
            String spec = "General Medicine";
            UUID docId = null;
            if (n.getDoctor() != null) {
                Doctor d = n.getDoctor();
                docId = d.getId();
                spec = d.getSpecialization();
                if (d.getUser() != null) {
                    docName = "Dr. " + (d.getUser().getFirstName() + " " + (d.getUser().getLastName() != null ? d.getUser().getLastName() : "")).trim();
                }
            }
            nextDto = new PatientDashboardDto.NextAppointmentDto(
                    n.getId(),
                    n.getAppointmentNumber(),
                    docId,
                    docName,
                    spec,
                    n.getScheduledStartTime(),
                    n.getScheduledEndTime(),
                    n.getStatus(),
                    n.getReasonForVisit()
            );
        }

        // Active Prescriptions count
        List<Prescription> prescriptions = prescriptionRepository.findByPatientIdOrderByPrescribedAtDesc(patientId);
        long activePrescriptions = prescriptions.stream()
                .filter(p -> p.getStatus() == null || "ACTIVE".equalsIgnoreCase(p.getStatus()))
                .count();

        // Available Laboratory Reports count (strictly finalized/verified reports only)
        List<LabReport> finalizedLabReports = labReportRepository.findByPatientIdOrderByOrderedAtDesc(patientId).stream()
                .filter(this::isFinalizedLabReport)
                .collect(Collectors.toList());
        long availableLabReports = finalizedLabReports.size();

        // Build recent timeline activity feed
        List<PatientDashboardDto.RecentActivityDto> activities = new ArrayList<>();

        for (Appointment a : allAppts.stream().limit(5).collect(Collectors.toList())) {
            String doc = a.getDoctor() != null && a.getDoctor().getUser() != null
                    ? "Dr. " + a.getDoctor().getUser().getFirstName() + " " + a.getDoctor().getUser().getLastName()
                    : "Doctor";
            activities.add(new PatientDashboardDto.RecentActivityDto(
                    "appt-" + a.getId(),
                    "APPOINTMENT",
                    "Consultation with " + doc,
                    "#" + a.getAppointmentNumber() + " • " + (a.getReasonForVisit() != null ? a.getReasonForVisit() : "Consultation"),
                    a.getScheduledStartTime(),
                    a.getStatus()
            ));
        }

        for (Prescription p : prescriptions.stream().limit(3).collect(Collectors.toList())) {
            activities.add(new PatientDashboardDto.RecentActivityDto(
                    "rx-" + p.getId(),
                    "PRESCRIPTION",
                    "Prescription: " + p.getMedicationName(),
                    p.getDosage() + " • " + p.getFrequency(),
                    p.getPrescribedAt(),
                    p.getStatus()
            ));
        }

        for (LabReport l : finalizedLabReports.stream().limit(3).collect(Collectors.toList())) {
            activities.add(new PatientDashboardDto.RecentActivityDto(
                    "lab-" + l.getId(),
                    "LAB_REPORT",
                    "Diagnostic Report: " + l.getTestName(),
                    "Category: " + l.getCategory() + (l.getResultSummary() != null ? " • " + l.getResultSummary() : ""),
                    l.getFinalizedAt() != null ? l.getFinalizedAt() : (l.getCompletedAt() != null ? l.getCompletedAt() : l.getOrderedAt()),
                    l.getStatus()
            ));
        }

        // Sort activities newest first and limit to 5
        activities.sort((a1, a2) -> a2.getTimestamp().compareTo(a1.getTimestamp()));
        List<PatientDashboardDto.RecentActivityDto> topActivities = activities.stream().limit(5).collect(Collectors.toList());

        String effectiveName = patient.getEffectiveFullName();
        String fullName = "Unknown Patient".equals(effectiveName) ? "Patient" : effectiveName;
        String email = patient.getEffectiveEmail() != null ? patient.getEffectiveEmail() : "";

        boolean isProfileComplete = patient.getBloodGroup() != null && !patient.getBloodGroup().isBlank()
                && patient.getEmergencyContactPhone() != null && !patient.getEmergencyContactPhone().isBlank();

        return new PatientDashboardDto(
                patient.getId(),
                patient.getPatientCode(),
                fullName,
                email,
                isProfileComplete,
                upcomingAppointments,
                completedAppointments,
                activePrescriptions,
                availableLabReports,
                nextDto,
                topActivities
        );
    }

    /**
     * Retrieves eligible doctors for patient discovery without exposing private staff data.
     */
    @Transactional(readOnly = true)
    public List<PatientDoctorDto> getDoctorDirectory(String specialization) {
        return getDoctorDirectory(specialization, null, null);
    }

    /**
     * Retrieves eligible doctors filtered by specialization, search query (name/specialization/qualification),
     * and optional availability status without exposing confidential staff information.
     */
    @Transactional(readOnly = true)
    public List<PatientDoctorDto> getDoctorDirectory(String specialization, String search, Boolean available) {
        List<Doctor> doctors;
        if (specialization != null && !specialization.trim().isBlank() && !"ALL".equalsIgnoreCase(specialization)) {
            doctors = doctorRepository.findBySpecializationIgnoreCase(specialization.trim());
        } else {
            doctors = doctorRepository.findAll();
        }

        String normalizedSearch = (search != null && !search.trim().isBlank()) ? search.trim().toLowerCase() : null;

        return doctors.stream()
                .filter(this::isDoctorAccountActive)
                .filter(d -> available == null || Boolean.TRUE.equals(d.getIsAvailable()) == available.booleanValue())
                .filter(d -> {
                    if (normalizedSearch == null) return true;
                    String docName = extractDoctorName(d).toLowerCase();
                    String spec = d.getSpecialization() != null ? d.getSpecialization().toLowerCase() : "";
                    String qual = d.getQualification() != null ? d.getQualification().toLowerCase() : "";
                    return docName.contains(normalizedSearch)
                            || spec.contains(normalizedSearch)
                            || qual.contains(normalizedSearch);
                })
                .map(PatientDoctorDto::fromEntity)
                .collect(Collectors.toList());
    }

    /**
     * Retrieves approved public details for a specific doctor along with working hours,
     * open slots for today, and strictly the authenticated patient's own visit history with this doctor.
     */
    @Transactional(readOnly = true)
    public PatientDoctorDetailsDto getDoctorDetails(Authentication authentication, UUID doctorId) {
        Optional<Patient> patientOpt = findAuthenticatedPatientOptional(authentication);

        Doctor doctor = doctorRepository.findById(doctorId)
                .orElseThrow(() -> new ResourceNotFoundException("Doctor", "id", doctorId));

        DoctorSlotsResponseDto todaySlots = getDoctorSlots(doctorId, LocalDate.now(ZoneOffset.UTC));

        // Scope visit relationship strictly to the authenticated patient only
        List<Appointment> myVisits = patientOpt.isPresent()
                ? appointmentRepository.findByDoctorIdAndPatientIdOrderByScheduledStartTimeDesc(doctorId, patientOpt.get().getId())
                : Collections.emptyList();

        Set<UUID> apptIdsWithConsultations = Collections.emptySet();
        if (patientOpt.isPresent() && consultationRepository != null) {
            apptIdsWithConsultations = consultationRepository
                    .findByDoctorIdAndPatientIdOrderByConsultationDateDesc(doctorId, patientOpt.get().getId())
                    .stream()
                    .map(c -> c.getAppointment() != null ? c.getAppointment().getId() : null)
                    .filter(Objects::nonNull)
                    .collect(Collectors.toSet());
        }

        final Set<UUID> consultationApptSet = apptIdsWithConsultations;
        List<PatientDoctorDetailsDto.PatientDoctorVisitDto> visitDtos = myVisits.stream()
                .map(a -> new PatientDoctorDetailsDto.PatientDoctorVisitDto(
                        a.getId(),
                        a.getAppointmentNumber(),
                        a.getScheduledStartTime(),
                        a.getScheduledEndTime(),
                        a.getStatus(),
                        a.getReasonForVisit(),
                        consultationApptSet.contains(a.getId())
                ))
                .collect(Collectors.toList());

        OffsetDateTime lastVisitDate = myVisits.stream()
                .filter(a -> !"CANCELLED".equalsIgnoreCase(a.getStatus()))
                .map(Appointment::getScheduledStartTime)
                .filter(Objects::nonNull)
                .findFirst()
                .orElse(null);

        PatientDoctorDetailsDto dto = new PatientDoctorDetailsDto();
        dto.setId(doctor.getId());
        dto.setFullName(extractDoctorName(doctor));
        if (doctor.getUser() != null && doctor.getUser().getAvatarUrl() != null && !doctor.getUser().getAvatarUrl().isBlank()) {
            dto.setAvatarUrl(doctor.getUser().getAvatarUrl().trim());
        }
        dto.setSpecialization(doctor.getSpecialization());
        dto.setQualification(doctor.getQualification());
        dto.setConsultationFee(doctor.getConsultationFee() != null ? doctor.getConsultationFee().doubleValue() : null);
        dto.setIsAvailable(isDoctorSelectable(doctor));
        dto.setBiography(doctor.getBiography());
        dto.setWorkingHours(PatientDoctorDto.STANDARD_WORKING_HOURS);
        dto.setLunchBreak("01:00 PM - 02:00 PM");
        dto.setSlotDurationMinutes(30);
        dto.setTodayAvailableSlots(todaySlots.getAvailableSlots());
        dto.setTotalPatientVisitsWithDoctor(myVisits.stream().filter(a -> !"CANCELLED".equalsIgnoreCase(a.getStatus())).count());
        dto.setLastVisitDate(lastVisitDate);
        dto.setPatientAppointmentsWithDoctor(visitDtos);
        return dto;
    }

    /**
     * Calculates real available 30-minute consultation slots for a doctor on a given date.
     * Excludes booked slots and past slots, respecting hospital working hours.
     */
    @Transactional(readOnly = true)
    public DoctorSlotsResponseDto getDoctorSlots(UUID doctorId, LocalDate date) {
        Doctor doctor = doctorRepository.findById(doctorId)
                .orElseThrow(() -> new ResourceNotFoundException("Doctor", "id", doctorId));

        String doctorName = "Dr. Practitioner";
        if (doctor.getUser() != null) {
            doctorName = "Dr. " + (doctor.getUser().getFirstName() + " " + (doctor.getUser().getLastName() != null ? doctor.getUser().getLastName() : "")).trim();
        }

        LocalDate queryDate = (date != null) ? date : LocalDate.now(ZoneOffset.UTC);
        LocalDate today = LocalDate.now(ZoneOffset.UTC);
        OffsetDateTime now = OffsetDateTime.now(ZoneOffset.UTC);
        boolean doctorSelectable = isDoctorSelectable(doctor);

        // If date is in past or doctor is inactive/unavailable, return 0 slots
        if (queryDate.isBefore(today) || !doctorSelectable) {
            return new DoctorSlotsResponseDto(
                    doctor.getId(),
                    doctorName,
                    doctor.getSpecialization(),
                    queryDate,
                    doctorSelectable,
                    Collections.emptyList()
            );
        }

        OffsetDateTime startOfDay = queryDate.atStartOfDay().atOffset(ZoneOffset.UTC);
        OffsetDateTime endOfDay = startOfDay.plusDays(1).minusNanos(1);

        // Fetch active booked appointments for this doctor on query date
        List<Appointment> bookedAppts = appointmentRepository.findByDoctorId(doctorId).stream()
                .filter(a -> !"CANCELLED".equalsIgnoreCase(a.getStatus()))
                .filter(a -> !a.getScheduledStartTime().isBefore(startOfDay) && !a.getScheduledStartTime().isAfter(endOfDay))
                .collect(Collectors.toList());

        List<String> availableSlots = new ArrayList<>();

        for (LocalTime slotTime : STANDARD_SLOTS) {
            OffsetDateTime slotStart = queryDate.atTime(slotTime).atOffset(ZoneOffset.UTC);
            OffsetDateTime slotEnd = slotStart.plusMinutes(30);

            // Don't offer slots in the past
            if (queryDate.isEqual(today) && slotStart.isBefore(now)) {
                continue;
            }

            // Check if slot overlaps with any active appointment
            boolean isBooked = bookedAppts.stream().anyMatch(a ->
                    a.getScheduledStartTime().isBefore(slotEnd) && a.getScheduledEndTime().isAfter(slotStart));

            if (!isBooked) {
                availableSlots.add(slotTime.format(SLOT_FORMATTER));
            }
        }

        return new DoctorSlotsResponseDto(
                doctor.getId(),
                doctorName,
                doctor.getSpecialization(),
                queryDate,
                doctor.getIsAvailable(),
                availableSlots
        );
    }

    /**
     * Books an appointment for the authenticated patient with concurrency and double-booking protection.
     */
    @Transactional
    public synchronized AppointmentResponseDto bookAppointment(
            Authentication authentication,
            PatientBookAppointmentRequestDto dto) {

        Patient patient = resolveOrProvisionPatientForWrite(authentication);

        Doctor doctor = doctorRepository.findLockedById(dto.getDoctorId())
                .orElseThrow(() -> new ResourceNotFoundException("Doctor", "id", dto.getDoctorId()));

        if (!isDoctorSelectable(doctor)) {
            throw new IllegalStateException("Selected doctor is currently inactive, unavailable, or on leave.");
        }

        LocalDate today = LocalDate.now(ZoneOffset.UTC);
        if (dto.getAppointmentDate().isBefore(today)) {
            throw new IllegalArgumentException("Cannot book an appointment for a date in the past.");
        }

        LocalTime slotTime = parseSlotTime(dto.getAppointmentTime());
        OffsetDateTime startTime = dto.getAppointmentDate().atTime(slotTime).atOffset(ZoneOffset.UTC);
        OffsetDateTime endTime = startTime.plusMinutes(30);
        OffsetDateTime now = OffsetDateTime.now(ZoneOffset.UTC);

        if (startTime.isBefore(now)) {
            throw new IllegalArgumentException("Cannot book an appointment time slot in the past.");
        }

        // 1. Concurrency / Double-Booking Prevention: Doctor Check
        List<Appointment> doctorConflicts = appointmentRepository.findOverlappingAppointments(doctor.getId(), startTime, endTime);
        if (!doctorConflicts.isEmpty()) {
            throw new IllegalStateException("Double-booking prevented: This slot is already booked for Dr. " +
                    (doctor.getUser() != null ? doctor.getUser().getLastName() : "practitioner") + ". Please select another time slot.");
        }

        // 2. Patient Conflict Prevention: Patient Check
        List<Appointment> patientConflicts = appointmentRepository.findOverlappingPatientAppointments(patient.getId(), startTime, endTime);
        if (!patientConflicts.isEmpty()) {
            throw new IllegalStateException("Scheduling conflict: You already have an active appointment scheduled during this time slot.");
        }

        // 3. Generate unique appointment number
        String appointmentNumber = generateUniqueAppointmentNumber();

        Appointment appointment = new Appointment();
        appointment.setAppointmentNumber(appointmentNumber);
        appointment.setPatient(patient);
        appointment.setDoctor(doctor);
        appointment.setScheduledStartTime(startTime);
        appointment.setScheduledEndTime(endTime);
        appointment.setStatus("SCHEDULED");
        appointment.setReasonForVisit(dto.getReasonForVisit() != null && !dto.getReasonForVisit().trim().isBlank()
                ? dto.getReasonForVisit().trim()
                : "General Consultation");
        appointment.setCreatedAt(now);

        appointment = appointmentRepository.save(appointment);
        log.info("Patient {} booked appointment {} with Doctor {} for {}",
                patient.getPatientCode(), appointmentNumber, doctor.getId(), startTime);

        return AppointmentResponseDto.fromEntity(appointment);
    }

    /**
     * Retrieves all appointments belonging strictly to the authenticated patient.
     */
    @Transactional(readOnly = true)
    public List<AppointmentResponseDto> getMyAppointments(Authentication authentication) {
        Optional<Patient> patientOpt = findAuthenticatedPatientOptional(authentication);
        if (patientOpt.isEmpty()) {
            return Collections.emptyList();
        }
        List<Appointment> appointments = appointmentRepository.findByPatientIdOrderByScheduledStartTimeDesc(patientOpt.get().getId());

        return appointments.stream()
                .map(AppointmentResponseDto::fromEntity)
                .collect(Collectors.toList());
    }

    /**
     * Retrieves single appointment details strictly verifying appointment ownership.
     */
    @Transactional(readOnly = true)
    public AppointmentResponseDto getAppointmentDetails(Authentication authentication, UUID appointmentId) {
        Patient patient = findAuthenticatedPatientOptional(authentication).orElse(null);
        Appointment appointment = appointmentRepository.findById(appointmentId)
                .orElseThrow(() -> new ResourceNotFoundException("Appointment", "id", appointmentId));

        verifyAppointmentOwnership(patient, appointment);
        return AppointmentResponseDto.fromEntity(appointment);
    }

    /**
     * Reschedules an eligible appointment owned by the authenticated patient
     * with slot, working-hours, doctor double-booking, and patient conflict validation.
     */
    @Transactional
    public synchronized AppointmentResponseDto rescheduleAppointment(
            Authentication authentication,
            UUID appointmentId,
            PatientRescheduleAppointmentDto dto) {

        Patient patient = findAuthenticatedPatientOptional(authentication).orElse(null);
        Appointment appointment = appointmentRepository.findById(appointmentId)
                .orElseThrow(() -> new ResourceNotFoundException("Appointment", "id", appointmentId));

        verifyAppointmentOwnership(patient, appointment);

        if (dto == null) {
            throw new IllegalArgumentException("Rescheduling details are required.");
        }

        String currentStatus = appointment.getStatus() != null ? appointment.getStatus().trim().toUpperCase() : "";
        validatePatientMutableStatus(currentStatus, "reschedule");

        OffsetDateTime now = OffsetDateTime.now(ZoneOffset.UTC);
        if (appointment.getScheduledStartTime() != null && appointment.getScheduledStartTime().isBefore(now)) {
            throw new IllegalArgumentException("Past appointments cannot be rescheduled.");
        }

        Doctor doctor = appointment.getDoctor();
        if (doctor != null && doctor.getId() != null) {
            doctor = doctorRepository.findLockedById(doctor.getId()).orElse(doctor);
        }
        if (!isDoctorSelectable(doctor)) {
            throw new IllegalStateException("Selected doctor is currently inactive, unavailable, or on leave.");
        }

        OffsetDateTime newStartTime;
        OffsetDateTime newEndTime;

        if (dto.getAppointmentDate() != null && dto.getAppointmentTime() != null && !dto.getAppointmentTime().isBlank()) {
            LocalDate today = LocalDate.now(ZoneOffset.UTC);
            if (dto.getAppointmentDate().isBefore(today)) {
                throw new IllegalArgumentException("Cannot reschedule an appointment to a date in the past.");
            }
            LocalTime slotTime = parseSlotTimeStrict(dto.getAppointmentTime());
            newStartTime = dto.getAppointmentDate().atTime(slotTime).atOffset(ZoneOffset.UTC);
            newEndTime = newStartTime.plusMinutes(30);
        } else if (dto.getNewStartTime() != null) {
            newStartTime = dto.getNewStartTime().withOffsetSameInstant(ZoneOffset.UTC);
            newEndTime = dto.getNewEndTime() != null
                    ? dto.getNewEndTime().withOffsetSameInstant(ZoneOffset.UTC)
                    : newStartTime.plusMinutes(30);
            if (!newEndTime.isAfter(newStartTime)) {
                throw new IllegalArgumentException("Appointment end time must be strictly after the start time.");
            }
        } else {
            throw new IllegalArgumentException("Please select a valid new consultation date and time slot.");
        }

        if (newStartTime.isBefore(now)) {
            throw new IllegalArgumentException("Cannot reschedule an appointment to a time slot in the past.");
        }

        // 1. Concurrency / Double-Booking Prevention: Doctor Check (excluding this appointment)
        List<Appointment> doctorConflicts = appointmentRepository
                .findOverlappingAppointments(doctor.getId(), newStartTime, newEndTime)
                .stream()
                .filter(a -> !a.getId().equals(appointmentId))
                .collect(Collectors.toList());
        if (!doctorConflicts.isEmpty()) {
            throw new IllegalStateException("Double-booking prevented: This slot is already booked for "
                    + extractDoctorName(doctor) + ". Please select another time slot.");
        }

        // 2. Patient Conflict Prevention: Patient Check (excluding this appointment)
        List<Appointment> patientConflicts = appointmentRepository
                .findOverlappingPatientAppointments(patient.getId(), newStartTime, newEndTime)
                .stream()
                .filter(a -> !a.getId().equals(appointmentId))
                .collect(Collectors.toList());
        if (!patientConflicts.isEmpty()) {
            throw new IllegalStateException("Scheduling conflict: You already have another active appointment scheduled during this time slot.");
        }

        appointment.setScheduledStartTime(newStartTime);
        appointment.setScheduledEndTime(newEndTime);
        appointment.setStatus("SCHEDULED");

        if (dto.getReason() != null && !dto.getReason().trim().isBlank()) {
            String note = dto.getReason().trim();
            appointment.setReasonForVisit(appendVisitNote(appointment.getReasonForVisit(), "Reschedule Reason: " + note));
        }

        appointment = appointmentRepository.save(appointment);
        log.info("Patient {} rescheduled appointment {} to {}",
                patient.getPatientCode(), appointment.getAppointmentNumber(), newStartTime);
        return AppointmentResponseDto.fromEntity(appointment);
    }

    /**
     * Cancels an eligible appointment owned by the authenticated patient and releases its slot.
     */
    @Transactional
    public synchronized AppointmentResponseDto cancelAppointment(
            Authentication authentication,
            UUID appointmentId,
            String reason) {

        Patient patient = findAuthenticatedPatientOptional(authentication).orElse(null);
        Appointment appointment = appointmentRepository.findById(appointmentId)
                .orElseThrow(() -> new ResourceNotFoundException("Appointment", "id", appointmentId));

        verifyAppointmentOwnership(patient, appointment);

        String currentStatus = appointment.getStatus() != null ? appointment.getStatus().trim().toUpperCase() : "";
        validatePatientMutableStatus(currentStatus, "cancel");

        OffsetDateTime now = OffsetDateTime.now(ZoneOffset.UTC);
        if (appointment.getScheduledStartTime() != null && appointment.getScheduledStartTime().isBefore(now)) {
            throw new IllegalStateException("Past appointments cannot be cancelled online. Please contact hospital reception.");
        }

        appointment.setStatus("CANCELLED");
        if (reason != null && !reason.trim().isBlank()) {
            String cleanReason = reason.trim();
            appointment.setReasonForVisit(appendVisitNote(appointment.getReasonForVisit(), "Cancellation Reason: " + cleanReason));
        }

        appointment = appointmentRepository.save(appointment);
        log.info("Patient {} cancelled appointment {}", patient.getPatientCode(), appointment.getAppointmentNumber());
        return AppointmentResponseDto.fromEntity(appointment);
    }

    private String appendVisitNote(String existing, String addition) {
        String combined = (existing != null && !existing.isBlank())
                ? existing + " | " + addition
                : addition;
        return combined.length() > 1000 ? combined.substring(0, 997) + "..." : combined;
    }

    private void verifyAppointmentOwnership(Patient authenticatedPatient, Appointment appointment) {
        if (authenticatedPatient == null || appointment.getPatient() == null
                || !appointment.getPatient().getId().equals(authenticatedPatient.getId())) {
            throw new AccessDeniedException("Access denied: You are not authorized to access or modify another patient's appointment.");
        }
    }

    /**
     * Retrieves all medical consultation records belonging strictly to the authenticated patient,
     * filtered chronologically with optional search and date range criteria.
     * Excludes raw internal doctor clinical notes.
     */
    @Transactional(readOnly = true)
    public List<PatientMedicalRecordDto> getMyMedicalRecords(
            Authentication authentication,
            String search,
            LocalDate fromDate,
            LocalDate toDate) {
        Optional<Patient> patientOpt = findAuthenticatedPatientOptional(authentication);
        if (patientOpt.isEmpty()) {
            return Collections.emptyList();
        }
        List<Consultation> consultations = consultationRepository.findByPatientIdOrderByConsultationDateDesc(patientOpt.get().getId());

        String normalizedSearch = (search != null && !search.trim().isBlank()) ? search.trim().toLowerCase() : null;

        return consultations.stream()
                .filter(c -> {
                    if (fromDate == null && toDate == null) return true;
                    if (c.getConsultationDate() == null) return false;
                    LocalDate consultDate = c.getConsultationDate().withOffsetSameInstant(ZoneOffset.UTC).toLocalDate();
                    if (fromDate != null && consultDate.isBefore(fromDate)) return false;
                    if (toDate != null && consultDate.isAfter(toDate)) return false;
                    return true;
                })
                .map(PatientMedicalRecordDto::fromEntity)
                .filter(dto -> {
                    if (normalizedSearch == null) return true;
                    return containsIgnoreCase(dto.getRecordCode(), normalizedSearch)
                            || containsIgnoreCase(dto.getAppointmentNumber(), normalizedSearch)
                            || containsIgnoreCase(dto.getDoctorName(), normalizedSearch)
                            || containsIgnoreCase(dto.getDoctorSpecialization(), normalizedSearch)
                            || containsIgnoreCase(dto.getDiagnosis(), normalizedSearch)
                            || containsIgnoreCase(dto.getChiefComplaint(), normalizedSearch)
                            || containsIgnoreCase(dto.getSymptoms(), normalizedSearch)
                            || containsIgnoreCase(dto.getTreatmentPlan(), normalizedSearch)
                            || containsIgnoreCase(dto.getFollowUpInstructions(), normalizedSearch);
                })
                .collect(Collectors.toList());
    }

    /**
     * Retrieves a single medical record belonging strictly to the authenticated patient.
     */
    @Transactional(readOnly = true)
    public PatientMedicalRecordDto getMedicalRecordDetails(Authentication authentication, UUID recordId) {
        Patient patient = findAuthenticatedPatientOptional(authentication).orElse(null);
        Consultation consultation = consultationRepository.findById(recordId)
                .orElseThrow(() -> new ResourceNotFoundException("Medical record", "id", recordId));

        if (patient == null || consultation.getPatient() == null || !consultation.getPatient().getId().equals(patient.getId())) {
            throw new AccessDeniedException("Access denied: You are not authorized to access another patient's medical record.");
        }

        return PatientMedicalRecordDto.fromEntity(consultation);
    }

    /**
     * Retrieves all prescriptions belonging strictly to the authenticated patient,
     * with optional status (ALL / ACTIVE / PAST) and search filters.
     */
    @Transactional(readOnly = true)
    public List<PatientPrescriptionDto> getMyPrescriptions(
            Authentication authentication,
            String statusFilter,
            String search) {
        Optional<Patient> patientOpt = findAuthenticatedPatientOptional(authentication);
        if (patientOpt.isEmpty()) {
            return Collections.emptyList();
        }
        List<Prescription> prescriptions = prescriptionRepository.findByPatientIdOrderByPrescribedAtDesc(patientOpt.get().getId());

        String normalizedStatus = (statusFilter != null && !statusFilter.trim().isBlank()) ? statusFilter.trim().toUpperCase() : "ALL";
        String normalizedSearch = (search != null && !search.trim().isBlank()) ? search.trim().toLowerCase() : null;

        return prescriptions.stream()
                .filter(p -> {
                    if ("ALL".equals(normalizedStatus)) return true;
                    String pStatus = p.getStatus() != null ? p.getStatus().trim().toUpperCase() : "ACTIVE";
                    if ("ACTIVE".equals(normalizedStatus)) {
                        return "ACTIVE".equals(pStatus);
                    }
                    if ("PAST".equals(normalizedStatus) || "HISTORY".equals(normalizedStatus)) {
                        return !"ACTIVE".equals(pStatus);
                    }
                    return normalizedStatus.equals(pStatus);
                })
                .map(PatientPrescriptionDto::fromEntity)
                .filter(dto -> {
                    if (normalizedSearch == null) return true;
                    return containsIgnoreCase(dto.getPrescriptionCode(), normalizedSearch)
                            || containsIgnoreCase(dto.getMedicationName(), normalizedSearch)
                            || containsIgnoreCase(dto.getDosage(), normalizedSearch)
                            || containsIgnoreCase(dto.getFrequency(), normalizedSearch)
                            || containsIgnoreCase(dto.getInstructions(), normalizedSearch)
                            || containsIgnoreCase(dto.getDoctorName(), normalizedSearch)
                            || containsIgnoreCase(dto.getDoctorSpecialization(), normalizedSearch)
                            || containsIgnoreCase(dto.getDiagnosis(), normalizedSearch);
                })
                .collect(Collectors.toList());
    }

    /**
     * Retrieves a single prescription belonging strictly to the authenticated patient.
     */
    @Transactional(readOnly = true)
    public PatientPrescriptionDto getPrescriptionDetails(Authentication authentication, UUID prescriptionId) {
        Patient patient = findAuthenticatedPatientOptional(authentication).orElse(null);
        Prescription prescription = prescriptionRepository.findById(prescriptionId)
                .orElseThrow(() -> new ResourceNotFoundException("Prescription", "id", prescriptionId));

        if (patient == null || prescription.getPatient() == null || !prescription.getPatient().getId().equals(patient.getId())) {
            throw new AccessDeniedException("Access denied: You are not authorized to access another patient's prescription.");
        }

        return PatientPrescriptionDto.fromEntity(prescription);
    }

    private boolean containsIgnoreCase(String value, String needle) {
        return value != null && value.toLowerCase().contains(needle);
    }

    private void validatePatientMutableStatus(String status, String action) {
        if ("COMPLETED".equals(status)) {
            throw new IllegalStateException("Completed appointments cannot be " + ("cancel".equals(action) ? "cancelled." : "rescheduled."));
        }
        if ("CANCELLED".equals(status)) {
            throw new IllegalStateException("Cancelled appointments cannot be " + ("cancel".equals(action) ? "cancelled again." : "rescheduled."));
        }
        if ("IN_PROGRESS".equals(status)) {
            throw new IllegalStateException("Appointments currently in progress cannot be " + ("cancel".equals(action) ? "cancelled." : "rescheduled."));
        }
        if (!PATIENT_MUTABLE_STATUSES.contains(status)) {
            throw new IllegalStateException("Checked-in or waiting appointments cannot be "
                    + ("cancel".equals(action) ? "cancelled" : "rescheduled")
                    + " through the patient portal. Please contact hospital reception.");
        }
    }

    private boolean isFinalizedLabReport(LabReport report) {
        if (report == null || report.getStatus() == null) {
            return false;
        }
        String status = report.getStatus().trim().toUpperCase();
        if ("VERIFIED".equals(status)) {
            return true;
        }
        return "COMPLETED".equals(status) && report.getFinalizedAt() != null;
    }

    private boolean isDoctorAccountActive(Doctor doctor) {
        if (doctor == null || doctor.getUser() == null || Boolean.FALSE.equals(doctor.getUser().getIsActive())
                || doctor.getUser().getRole() != UserRole.DOCTOR) {
            return false;
        }
        if (staffRepository != null) {
            Optional<Staff> staffOpt = staffRepository.findByUserId(doctor.getUser().getId());
            if (staffOpt.isPresent()) {
                Staff staff = staffOpt.get();
                if (Boolean.FALSE.equals(staff.getIsActive()) || staff.getRole() != UserRole.DOCTOR) {
                    return false;
                }
            }
        }
        return true;
    }

    private boolean isDoctorSelectable(Doctor doctor) {
        return isDoctorAccountActive(doctor) && Boolean.TRUE.equals(doctor.getIsAvailable());
    }

    private String extractDoctorName(Doctor doctor) {
        if (doctor == null || doctor.getUser() == null) {
            return "Dr. Practitioner";
        }
        User u = doctor.getUser();
        return "Dr. " + (u.getFirstName() + " " + (u.getLastName() != null ? u.getLastName() : "")).trim();
    }

    private LocalTime parseSlotTime(String slotStr) {
        return parseSlotTimeStrict(slotStr);
    }

    private LocalTime parseSlotTimeStrict(String slotStr) {
        if (slotStr == null || slotStr.trim().isBlank()) {
            throw new IllegalArgumentException("Appointment slot time cannot be blank.");
        }
        String clean = slotStr.trim().toUpperCase();
        LocalTime parsed;
        try {
            if (clean.contains("AM") || clean.contains("PM")) {
                parsed = LocalTime.parse(clean, SLOT_FORMATTER);
            } else {
                parsed = LocalTime.parse(clean);
            }
        } catch (Exception e) {
            throw new IllegalArgumentException("Invalid consultation time slot format: '" + slotStr + "'.");
        }
        if (!Arrays.asList(STANDARD_SLOTS).contains(parsed)) {
            throw new IllegalArgumentException("Selected time slot '" + slotStr + "' is outside hospital consultation hours.");
        }
        return parsed;
    }

    private synchronized String generateUniqueAppointmentNumber() {
        long count = appointmentRepository.count() + 1;
        String candidate = String.format("APT-%05d", count);
        int safety = 0;
        while (appointmentRepository.existsByAppointmentNumber(candidate) && safety < 1000) {
            count++;
            candidate = String.format("APT-%05d", count);
            safety++;
        }
        return candidate;
    }
}
