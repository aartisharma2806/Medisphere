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

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalTime;
import java.time.OffsetDateTime;
import java.time.ZoneOffset;
import java.time.format.DateTimeFormatter;
import java.util.*;
import java.util.stream.Collectors;

/**
 * Service managing Doctor clinical workflows: appointments, consultations,
 * prescriptions, patient histories, diagnostic lab reports, and practice schedules.
 */
@Service
public class DoctorService {

    private static final Logger log = LoggerFactory.getLogger(DoctorService.class);

    private final DoctorRepository doctorRepository;
    private final AppointmentRepository appointmentRepository;
    private final PatientRepository patientRepository;
    private final UserRepository userRepository;
    private final ConsultationRepository consultationRepository;
    private final PrescriptionRepository prescriptionRepository;
    private final LabReportRepository labReportRepository;
    private final StaffRepository staffRepository;

    public DoctorService(
            DoctorRepository doctorRepository,
            AppointmentRepository appointmentRepository,
            PatientRepository patientRepository,
            UserRepository userRepository,
            ConsultationRepository consultationRepository,
            PrescriptionRepository prescriptionRepository,
            LabReportRepository labReportRepository) {
        this(
                doctorRepository,
                appointmentRepository,
                patientRepository,
                userRepository,
                consultationRepository,
                prescriptionRepository,
                labReportRepository,
                null
        );
    }

    @org.springframework.beans.factory.annotation.Autowired
    public DoctorService(
            DoctorRepository doctorRepository,
            AppointmentRepository appointmentRepository,
            PatientRepository patientRepository,
            UserRepository userRepository,
            ConsultationRepository consultationRepository,
            PrescriptionRepository prescriptionRepository,
            LabReportRepository labReportRepository,
            StaffRepository staffRepository) {
        this.doctorRepository = doctorRepository;
        this.appointmentRepository = appointmentRepository;
        this.patientRepository = patientRepository;
        this.userRepository = userRepository;
        this.consultationRepository = consultationRepository;
        this.prescriptionRepository = prescriptionRepository;
        this.labReportRepository = labReportRepository;
        this.staffRepository = staffRepository;
    }

    /**
     * Resolves an explicitly provisioned Doctor entity for the authenticated user without any implicit writes.
     * Refuses to auto-create Doctor records for ADMIN, non-DOCTOR users, or during read requests.
     */
    public Doctor resolveCurrentDoctor(Authentication authentication) {
        UUID userId = UserPrincipal.getUserId(authentication);
        Optional<Doctor> existing = doctorRepository.findByUserId(userId);
        if (existing.isEmpty()) {
            Optional<User> userOpt = userRepository.findById(userId);
            boolean isAdminCaller = hasAuthority(authentication, "ROLE_ADMIN")
                    || "ADMIN".equalsIgnoreCase(UserPrincipal.getRole(authentication))
                    || userOpt.map(u -> u.getRole() == UserRole.ADMIN).orElse(false);
            if (isAdminCaller) {
                throw new AccessDeniedException(
                        "Access denied: Clinical doctor workspace operations require a provisioned DOCTOR profile and cannot auto-provision an ADMIN account.");
            }
            if (userOpt.isPresent() && userOpt.get().getRole() != UserRole.DOCTOR) {
                throw new AccessDeniedException(
                        "Access denied: Clinical doctor workspace operations are restricted to DOCTOR accounts.");
            }
            throw new ResourceNotFoundException("Doctor profile not found for user: " + userId + ". Explicit staff provisioning is required.");
        }

        Doctor doctor = existing.get();
        User user = doctor.getUser();
        if (user == null || Boolean.FALSE.equals(user.getIsActive()) || user.getRole() != UserRole.DOCTOR) {
            throw new AccessDeniedException("Access denied: Doctor clinical workspace requires an active DOCTOR account.");
        }
        if (staffRepository != null) {
            Optional<Staff> staffOpt = staffRepository.findByUserId(userId);
            if (staffOpt.isPresent()) {
                Staff staff = staffOpt.get();
                if (Boolean.FALSE.equals(staff.getIsActive()) || staff.getRole() != UserRole.DOCTOR) {
                    throw new AccessDeniedException("Access denied: Doctor staff account is inactive or reassigned.");
                }
            }
        }
        return doctor;
    }

    private boolean hasAuthority(Authentication authentication, String authorityName) {
        if (authentication == null || authentication.getAuthorities() == null) {
            return false;
        }
        return authentication.getAuthorities().stream()
                .anyMatch(a -> authorityName.equalsIgnoreCase(a.getAuthority()));
    }

    /**
     * Returns aggregated KPI metrics and clinical lists for the Doctor Overview workspace.
     */
    @Transactional(readOnly = true)
    public DoctorDashboardDto getDashboardOverview(Authentication authentication) {
        Doctor doctor = resolveCurrentDoctor(authentication);
        UUID doctorId = doctor.getId();

        LocalDate today = LocalDate.now(ZoneOffset.UTC);
        OffsetDateTime startOfDay = today.atStartOfDay().atOffset(ZoneOffset.UTC);
        OffsetDateTime endOfDay = startOfDay.plusDays(1).minusNanos(1);
        OffsetDateTime now = OffsetDateTime.now(ZoneOffset.UTC);

        // 4 Primary KPI Metrics
        long todayApptsCount = appointmentRepository.countByDoctorIdAndScheduledStartTimeBetween(doctorId, startOfDay, endOfDay);
        long pendingConsultations = appointmentRepository.countByDoctorIdAndScheduledStartTimeBetweenAndStatusIn(
                doctorId, startOfDay, endOfDay, Arrays.asList("SCHEDULED", "CONFIRMED", "WAITING", "CHECKED_IN", "IN_PROGRESS"));
        long completedConsultations = appointmentRepository.countByDoctorIdAndStatus(doctorId, "COMPLETED");
        long totalAssignedPatients = patientRepository.countDistinctPatientsByDoctorId(doctorId);

        // Today's Appointment Schedule
        List<Appointment> todayAppts = appointmentRepository.findByDoctorIdAndScheduledStartTimeBetweenOrderByScheduledStartTimeAsc(
                doctorId, startOfDay, endOfDay);
        List<DoctorAppointmentDto> todaySchedule = todayAppts.stream()
                .map(DoctorAppointmentDto::fromEntity)
                .collect(Collectors.toList());

        // Upcoming Consultations
        List<Appointment> upcomingList = appointmentRepository.findTop10ByDoctorIdAndScheduledStartTimeAfterOrderByScheduledStartTimeAsc(
                doctorId, now);
        List<DoctorAppointmentDto> upcomingConsultations = upcomingList.stream()
                .map(DoctorAppointmentDto::fromEntity)
                .collect(Collectors.toList());

        // Recent Consultations
        List<ConsultationResponseDto> recentConsultations = consultationRepository.findTop10ByDoctorIdOrderByCreatedAtDesc(doctorId)
                .stream()
                .map(ConsultationResponseDto::fromEntity)
                .collect(Collectors.toList());

        // Recent Prescriptions
        List<PrescriptionResponseDto> recentPrescriptions = prescriptionRepository.findTop10ByDoctorIdOrderByPrescribedAtDesc(doctorId)
                .stream()
                .map(PrescriptionResponseDto::fromEntity)
                .collect(Collectors.toList());

        // Pending Lab Reports
        List<LabReportResponseDto> pendingLabReports = labReportRepository.findByDoctorIdOrderByOrderedAtDesc(doctorId)
                .stream()
                .limit(10)
                .map(LabReportResponseDto::fromEntity)
                .collect(Collectors.toList());

        // Today's Schedule Summary
        DoctorScheduleDto scheduleSummary = calculateDailySchedule(today, todayAppts);

        DoctorDashboardDto dto = new DoctorDashboardDto();
        dto.setDoctorId(doctorId);
        String docName = "Dr. Practitioner";
        if (doctor.getUser() != null) {
            docName = "Dr. " + (doctor.getUser().getFirstName() + " " + (doctor.getUser().getLastName() != null ? doctor.getUser().getLastName() : "")).trim();
        }
        dto.setDoctorName(docName);
        dto.setSpecialization(doctor.getSpecialization());
        dto.setQualification(doctor.getQualification());
        dto.setIsAvailable(doctor.getIsAvailable());

        dto.setTodayAppointmentsCount(todayApptsCount);
        dto.setPendingConsultationsCount(pendingConsultations);
        dto.setCompletedConsultationsCount(completedConsultations);
        dto.setTotalAssignedPatientsCount(totalAssignedPatients);

        dto.setTodaySchedule(todaySchedule);
        dto.setUpcomingConsultations(upcomingConsultations);
        dto.setRecentConsultations(recentConsultations);
        dto.setRecentPrescriptions(recentPrescriptions);
        dto.setPendingLabReports(pendingLabReports);
        dto.setTodayScheduleSummary(scheduleSummary);

        return dto;
    }

    /**
     * Searches and filters appointments scoped strictly to the logged-in doctor.
     */
    @Transactional(readOnly = true)
    public List<DoctorAppointmentDto> getAppointments(Authentication authentication, String search, String status, LocalDate date) {
        Doctor doctor = resolveCurrentDoctor(authentication);

        OffsetDateTime startDate = null;
        OffsetDateTime endDate = null;
        if (date != null) {
            startDate = date.atStartOfDay().atOffset(ZoneOffset.UTC);
            endDate = startDate.plusDays(1).minusNanos(1);
        }

        String cleanStatus = (status != null && !status.trim().isBlank() && !"ALL".equalsIgnoreCase(status))
                ? status.trim().toUpperCase()
                : null;
        String cleanSearch = (search != null && !search.trim().isBlank()) ? search.trim() : null;

        List<Appointment> appts = appointmentRepository.searchAppointments(
                doctor.getId(), cleanStatus, startDate, endDate, cleanSearch
        );

        return appts.stream().map(DoctorAppointmentDto::fromEntity).collect(Collectors.toList());
    }

    /**
     * Retrieves single appointment details, strictly verifying doctor authorization.
     */
    @Transactional(readOnly = true)
    public DoctorAppointmentDto getAppointmentById(Authentication authentication, UUID appointmentId) {
        Doctor doctor = resolveCurrentDoctor(authentication);
        Appointment appt = appointmentRepository.findById(appointmentId)
                .orElseThrow(() -> new ResourceNotFoundException("Appointment", "id", appointmentId));

        validateDoctorAccess(authentication, doctor, appt.getDoctor());

        return DoctorAppointmentDto.fromEntity(appt);
    }

    /**
     * Updates an appointment status (e.g., IN_PROGRESS, COMPLETED, CANCELLED).
     */
    @Transactional
    public DoctorAppointmentDto updateAppointmentStatus(Authentication authentication, UUID appointmentId, String newStatus) {
        Doctor doctor = resolveCurrentDoctor(authentication);
        Appointment appt = appointmentRepository.findById(appointmentId)
                .orElseThrow(() -> new ResourceNotFoundException("Appointment", "id", appointmentId));

        validateDoctorAccess(authentication, doctor, appt.getDoctor());

        String cleanStatus = newStatus.trim().toUpperCase();
        List<String> validStatuses = Arrays.asList("SCHEDULED", "CONFIRMED", "CHECKED_IN", "WAITING", "IN_PROGRESS", "COMPLETED", "CANCELLED");
        if (!validStatuses.contains(cleanStatus)) {
            throw new IllegalArgumentException("Invalid status: " + newStatus + ". Permitted: " + validStatuses);
        }

        appt.setStatus(cleanStatus);
        appt = appointmentRepository.save(appt);
        log.info("Doctor {} updated appointment {} to status {}", doctor.getId(), appt.getAppointmentNumber(), cleanStatus);
        return DoctorAppointmentDto.fromEntity(appt);
    }

    /**
     * Returns the patient directory scoped strictly to patients assigned to or treated by the logged-in doctor.
     */
    @Transactional(readOnly = true)
    public List<DoctorPatientSummaryDto> getAssignedPatients(Authentication authentication, String search) {
        Doctor doctor = resolveCurrentDoctor(authentication);
        String cleanSearch = (search != null && !search.trim().isBlank()) ? search.trim() : null;

        Map<UUID, Patient> scopedPatients = new LinkedHashMap<>();
        for (Patient p : patientRepository.findPatientsByDoctorId(doctor.getId(), cleanSearch)) {
            if (p != null && p.getId() != null) {
                scopedPatients.putIfAbsent(p.getId(), p);
            }
        }
        for (Consultation c : consultationRepository.findByDoctorIdOrderByConsultationDateDesc(doctor.getId())) {
            Patient p = c.getPatient();
            if (p != null && p.getId() != null && matchesPatientSearch(p, cleanSearch)) {
                scopedPatients.putIfAbsent(p.getId(), p);
            }
        }
        for (Prescription rx : prescriptionRepository.findByDoctorIdOrderByPrescribedAtDesc(doctor.getId())) {
            Patient p = rx.getPatient();
            if (p != null && p.getId() != null && matchesPatientSearch(p, cleanSearch)) {
                scopedPatients.putIfAbsent(p.getId(), p);
            }
        }
        for (LabReport lab : labReportRepository.findByDoctorIdOrderByOrderedAtDesc(doctor.getId())) {
            Patient p = lab.getPatient();
            if (p != null && p.getId() != null && matchesPatientSearch(p, cleanSearch)) {
                scopedPatients.putIfAbsent(p.getId(), p);
            }
        }

        return scopedPatients.values().stream().map(p -> {
            long totalConsultations = consultationRepository.findByDoctorIdAndPatientIdOrderByConsultationDateDesc(doctor.getId(), p.getId()).size();
            List<Appointment> appts = appointmentRepository.findByDoctorIdAndPatientIdOrderByScheduledStartTimeDesc(doctor.getId(), p.getId());
            OffsetDateTime lastVisit = appts.isEmpty() ? null : appts.get(0).getScheduledStartTime();
            return DoctorPatientSummaryDto.fromEntity(p, totalConsultations, lastVisit);
        }).collect(Collectors.toList());
    }

    private boolean matchesPatientSearch(Patient p, String cleanSearch) {
        if (cleanSearch == null) {
            return true;
        }
        String needle = cleanSearch.toLowerCase();
        if (p.getPatientCode() != null && p.getPatientCode().toLowerCase().contains(needle)) return true;
        if (p.getEffectiveFirstName() != null && p.getEffectiveFirstName().toLowerCase().contains(needle)) return true;
        if (p.getEffectiveLastName() != null && p.getEffectiveLastName().toLowerCase().contains(needle)) return true;
        return p.getEffectivePhoneNumber() != null && p.getEffectivePhoneNumber().toLowerCase().contains(needle);
    }

    /**
     * Retrieves full clinical patient details for the doctor workspace.
     */
    @Transactional(readOnly = true)
    public DoctorPatientDetailsDto getPatientDetails(Authentication authentication, UUID patientId) {
        Doctor doctor = resolveCurrentDoctor(authentication);
        Patient patient = patientRepository.findById(patientId)
                .orElseThrow(() -> new ResourceNotFoundException("Patient", "id", patientId));

        verifyDoctorPatientRelationship(authentication, doctor, patientId);

        List<Appointment> appts = appointmentRepository.findByDoctorIdAndPatientIdOrderByScheduledStartTimeDesc(doctor.getId(), patientId);
        List<Consultation> consultations = consultationRepository.findByDoctorIdAndPatientIdOrderByConsultationDateDesc(doctor.getId(), patientId);
        List<Prescription> prescriptions = prescriptionRepository.findByDoctorIdAndPatientIdOrderByPrescribedAtDesc(doctor.getId(), patientId);
        List<LabReport> labReports = labReportRepository.findByPatientIdOrderByOrderedAtDesc(patientId);

        OffsetDateTime lastVisit = appts.isEmpty() ? null : appts.get(0).getScheduledStartTime();
        DoctorPatientSummaryDto summary = DoctorPatientSummaryDto.fromEntity(patient, consultations.size(), lastVisit);

        return new DoctorPatientDetailsDto(
                summary,
                appts.stream().map(DoctorAppointmentDto::fromEntity).collect(Collectors.toList()),
                consultations.stream().map(ConsultationResponseDto::fromEntity).collect(Collectors.toList()),
                prescriptions.stream().map(PrescriptionResponseDto::fromEntity).collect(Collectors.toList()),
                labReports.stream().map(LabReportResponseDto::fromEntity).collect(Collectors.toList())
        );
    }

    /**
     * Records or updates a clinical consultation.
     */
    @Transactional
    public ConsultationResponseDto saveConsultation(Authentication authentication, ConsultationRequestDto dto) {
        Doctor doctor = resolveCurrentDoctor(authentication);
        if (dto == null || (dto.getPatientId() == null && dto.getAppointmentId() == null)) {
            throw new IllegalArgumentException("Either patientId or appointmentId must be provided.");
        }

        Patient patient;
        Appointment appt = null;
        if (dto.getAppointmentId() != null) {
            appt = appointmentRepository.findById(dto.getAppointmentId())
                    .orElseThrow(() -> new ResourceNotFoundException("Appointment", "id", dto.getAppointmentId()));
            validateDoctorAccess(authentication, doctor, appt.getDoctor());
            patient = appt.getPatient();
            if (patient == null) {
                throw new IllegalStateException("Appointment " + appt.getId() + " does not have an associated patient record.");
            }
            if (dto.getPatientId() != null && !patient.getId().equals(dto.getPatientId())) {
                throw new IllegalArgumentException("Appointment " + appt.getId() + " does not belong to patient " + dto.getPatientId() + ".");
            }
        } else {
            patient = patientRepository.findById(dto.getPatientId())
                    .orElseThrow(() -> new ResourceNotFoundException("Patient", "id", dto.getPatientId()));
        }

        verifyDoctorPatientRelationship(authentication, doctor, patient.getId());

        Consultation consultation = null;
        if (appt != null) {
            Optional<Consultation> existing = consultationRepository.findByAppointmentId(appt.getId());
            if (existing.isPresent()) {
                consultation = existing.get();
                validateDoctorAccess(authentication, doctor, consultation.getDoctor());
                if (consultation.getPatient() == null || !consultation.getPatient().getId().equals(patient.getId())) {
                    throw new IllegalStateException("Existing consultation record does not match the appointment patient.");
                }
            }
        }

        if (consultation == null) {
            consultation = new Consultation();
            consultation.setDoctor(doctor);
            consultation.setPatient(patient);
            consultation.setAppointment(appt);
            consultation.setConsultationDate(OffsetDateTime.now(ZoneOffset.UTC));
        }

        consultation.setChiefComplaint(dto.getChiefComplaint());
        consultation.setSymptoms(dto.getSymptoms());
        consultation.setDiagnosis(dto.getDiagnosis());
        consultation.setClinicalNotes(dto.getClinicalNotes());
        consultation.setTreatmentPlan(dto.getTreatmentPlan());
        consultation.setFollowUpInstructions(dto.getFollowUpInstructions());
        String resolvedStatus = (dto.getStatus() != null && !dto.getStatus().isBlank())
                ? dto.getStatus().trim().toUpperCase()
                : "COMPLETED";
        if (!"IN_PROGRESS".equals(resolvedStatus) && !"COMPLETED".equals(resolvedStatus)) {
            throw new IllegalArgumentException("Invalid consultation status '" + dto.getStatus() + "'. Permitted: IN_PROGRESS, COMPLETED.");
        }
        consultation.setStatus(resolvedStatus);

        consultation = consultationRepository.save(consultation);

        // If appointment linked, update appointment status to match consultation
        if (appt != null) {
            if ("COMPLETED".equalsIgnoreCase(consultation.getStatus())) {
                appt.setStatus("COMPLETED");
            } else {
                appt.setStatus("IN_PROGRESS");
            }
            appointmentRepository.save(appt);
        }

        log.info("Saved consultation {} for patient {} by doctor {}", consultation.getId(), patient.getId(), doctor.getId());
        return ConsultationResponseDto.fromEntity(consultation);
    }

    /**
     * Retrieves consultations scoped to the doctor.
     */
    @Transactional(readOnly = true)
    public List<ConsultationResponseDto> getConsultations(Authentication authentication, UUID patientId, String search) {
        Doctor doctor = resolveCurrentDoctor(authentication);

        List<Consultation> list;
        if (patientId != null) {
            list = consultationRepository.findByDoctorIdAndPatientIdOrderByConsultationDateDesc(doctor.getId(), patientId);
        } else {
            list = consultationRepository.searchDoctorConsultations(doctor.getId(), search);
        }

        return list.stream().map(ConsultationResponseDto::fromEntity).collect(Collectors.toList());
    }

    /**
     * Issues a digital prescription for a patient.
     */
    @Transactional
    public PrescriptionResponseDto createPrescription(Authentication authentication, PrescriptionRequestDto dto) {
        Doctor doctor = resolveCurrentDoctor(authentication);

        if (dto == null) {
            throw new IllegalArgumentException("Prescription request payload is required.");
        }
        if (dto.getMedicationName() == null || dto.getMedicationName().trim().isBlank()) {
            throw new IllegalArgumentException("Medication name is required.");
        }
        if (dto.getDosage() == null || dto.getDosage().trim().isBlank()) {
            throw new IllegalArgumentException("Dosage is required.");
        }
        if (dto.getPatientId() == null) {
            throw new IllegalArgumentException("Patient ID is required.");
        }

        Patient patient = patientRepository.findById(dto.getPatientId())
                .orElseThrow(() -> new ResourceNotFoundException("Patient", "id", dto.getPatientId()));

        verifyDoctorPatientRelationship(authentication, doctor, patient.getId());

        Prescription prescription = new Prescription();
        prescription.setDoctor(doctor);
        prescription.setPatient(patient);
        prescription.setMedicationName(dto.getMedicationName().trim());
        prescription.setDosage(dto.getDosage().trim());
        prescription.setFrequency(dto.getFrequency() != null && !dto.getFrequency().isBlank() ? dto.getFrequency().trim() : "Once daily");
        prescription.setDuration(dto.getDuration() != null && !dto.getDuration().isBlank() ? dto.getDuration().trim() : "7 days");
        prescription.setInstructions(dto.getInstructions() != null && !dto.getInstructions().isBlank() ? dto.getInstructions().trim() : "Take as directed.");
        prescription.setStatus("ACTIVE");

        if (dto.getConsultationId() != null) {
            Consultation consultation = consultationRepository.findById(dto.getConsultationId())
                    .orElseThrow(() -> new ResourceNotFoundException("Consultation", "id", dto.getConsultationId()));
            validateDoctorAccess(authentication, doctor, consultation.getDoctor());
            if (consultation.getPatient() == null || !consultation.getPatient().getId().equals(patient.getId())) {
                throw new IllegalArgumentException(
                        "Consultation " + dto.getConsultationId() + " does not belong to patient " + patient.getId() + ".");
            }
            prescription.setConsultation(consultation);
        }

        prescription = prescriptionRepository.save(prescription);
        log.info("Doctor {} issued prescription {} for patient {}", doctor.getId(), prescription.getId(), patient.getId());
        return PrescriptionResponseDto.fromEntity(prescription);
    }

    /**
     * Retrieves prescription history scoped to the doctor.
     */
    @Transactional(readOnly = true)
    public List<PrescriptionResponseDto> getPrescriptions(Authentication authentication, UUID patientId, String search) {
        Doctor doctor = resolveCurrentDoctor(authentication);

        List<Prescription> list;
        if (patientId != null) {
            list = prescriptionRepository.findByDoctorIdAndPatientIdOrderByPrescribedAtDesc(doctor.getId(), patientId);
        } else {
            list = prescriptionRepository.searchDoctorPrescriptions(doctor.getId(), search);
        }

        return list.stream().map(PrescriptionResponseDto::fromEntity).collect(Collectors.toList());
    }

    /**
     * Retrieves diagnostic laboratory reports (read-only for doctors).
     */
    @Transactional(readOnly = true)
    public List<LabReportResponseDto> getLabReports(Authentication authentication, UUID patientId, String status, String search) {
        Doctor doctor = resolveCurrentDoctor(authentication);

        List<LabReport> reports;
        if (patientId != null) {
            verifyDoctorPatientRelationship(authentication, doctor, patientId);
            String cleanStatus = (status != null && !status.trim().isBlank()) ? status.trim() : null;
            String cleanSearch = (search != null && !search.trim().isBlank()) ? search.trim().toLowerCase() : null;
            reports = labReportRepository.findByPatientIdOrderByOrderedAtDesc(patientId).stream()
                    .filter(r -> cleanStatus == null || (r.getStatus() != null && r.getStatus().equalsIgnoreCase(cleanStatus)))
                    .filter(r -> cleanSearch == null
                            || (r.getTestName() != null && r.getTestName().toLowerCase().contains(cleanSearch))
                            || (r.getCategory() != null && r.getCategory().toLowerCase().contains(cleanSearch)))
                    .collect(Collectors.toList());
        } else {
            reports = labReportRepository.searchDoctorLabReports(doctor.getId(), status, search);
        }

        return reports.stream().map(LabReportResponseDto::fromEntity).collect(Collectors.toList());
    }

    /**
     * Computes the daily consultation schedule with booked and available time slots.
     */
    @Transactional(readOnly = true)
    public DoctorScheduleDto getDoctorSchedule(Authentication authentication, LocalDate queryDate) {
        Doctor doctor = resolveCurrentDoctor(authentication);
        LocalDate targetDate = (queryDate != null) ? queryDate : LocalDate.now(ZoneOffset.UTC);

        OffsetDateTime startOfDay = targetDate.atStartOfDay().atOffset(ZoneOffset.UTC);
        OffsetDateTime endOfDay = startOfDay.plusDays(1).minusNanos(1);

        List<Appointment> dayAppts = appointmentRepository.findByDoctorIdAndScheduledStartTimeBetweenOrderByScheduledStartTimeAsc(
                doctor.getId(), startOfDay, endOfDay);

        return calculateDailySchedule(targetDate, dayAppts);
    }

    /**
     * Generates doctor-specific notifications and clinical alerts.
     */
    @Transactional(readOnly = true)
    public List<DoctorNotificationDto> getNotifications(Authentication authentication) {
        Doctor doctor = resolveCurrentDoctor(authentication);
        UUID doctorId = doctor.getId();

        LocalDate today = LocalDate.now(ZoneOffset.UTC);
        OffsetDateTime startOfDay = today.atStartOfDay().atOffset(ZoneOffset.UTC);
        OffsetDateTime endOfDay = startOfDay.plusDays(1).minusNanos(1);

        List<DoctorNotificationDto> notifs = new ArrayList<>();

        long todayCount = appointmentRepository.countByDoctorIdAndScheduledStartTimeBetween(doctorId, startOfDay, endOfDay);
        if (todayCount > 0) {
            notifs.add(new DoctorNotificationDto(
                    UUID.randomUUID(),
                    "Today's Appointments Scheduled",
                    "You have " + todayCount + " patient consultation(s) scheduled for today.",
                    "INFO",
                    "APPOINTMENT",
                    OffsetDateTime.now(ZoneOffset.UTC),
                    false
            ));
        }

        long waitingCount = appointmentRepository.countByDoctorIdAndScheduledStartTimeBetweenAndStatusIn(
                doctorId, startOfDay, endOfDay, Arrays.asList("WAITING", "CHECKED_IN"));
        if (waitingCount > 0) {
            notifs.add(new DoctorNotificationDto(
                    UUID.randomUUID(),
                    "Patients Waiting in Queue",
                    waitingCount + " patient(s) have checked in and are waiting for consultation.",
                    "WARNING",
                    "APPOINTMENT",
                    OffsetDateTime.now(ZoneOffset.UTC),
                    false
            ));
        }

        long labCount = labReportRepository.countByDoctorIdAndStatus(doctorId, "COMPLETED");
        if (labCount > 0) {
            notifs.add(new DoctorNotificationDto(
                    UUID.randomUUID(),
                    "Diagnostic Reports Ready",
                    labCount + " lab test report(s) are completed and ready for clinical review.",
                    "SUCCESS",
                    "LAB_RESULT",
                    OffsetDateTime.now(ZoneOffset.UTC),
                    false
            ));
        }

        return notifs;
    }

    /**
     * Retrieves the doctor's profile details.
     */
    @Transactional(readOnly = true)
    public DoctorProfileDto getDoctorProfile(Authentication authentication) {
        Doctor doctor = resolveCurrentDoctor(authentication);

        DoctorProfileDto dto = new DoctorProfileDto();
        dto.setId(doctor.getId());
        if (doctor.getUser() != null) {
            User u = doctor.getUser();
            dto.setUserId(u.getId());
            dto.setFullName((u.getFirstName() + " " + (u.getLastName() != null ? u.getLastName() : "")).trim());
            dto.setEmail(u.getEmail());
            dto.setPhoneNumber(u.getPhoneNumber());
        }
        dto.setLicenseNumber(doctor.getLicenseNumber());
        dto.setSpecialization(doctor.getSpecialization());
        dto.setQualification(doctor.getQualification());
        dto.setConsultationFee(doctor.getConsultationFee());
        dto.setIsAvailable(doctor.getIsAvailable());
        dto.setBiography(doctor.getBiography());

        return dto;
    }

    /**
     * Updates practice credentials, fee, biography, or availability.
     */
    @Transactional
    public DoctorProfileDto updateDoctorProfile(Authentication authentication, UpdateDoctorProfileDto dto) {
        Doctor doctor = resolveCurrentDoctor(authentication);

        if (dto.getSpecialization() != null && !dto.getSpecialization().isBlank()) {
            doctor.setSpecialization(dto.getSpecialization().trim());
        }
        if (dto.getQualification() != null && !dto.getQualification().isBlank()) {
            doctor.setQualification(dto.getQualification().trim());
        }
        if (dto.getConsultationFee() != null && dto.getConsultationFee().compareTo(BigDecimal.ZERO) >= 0) {
            doctor.setConsultationFee(dto.getConsultationFee());
        }
        if (dto.getIsAvailable() != null) {
            doctor.setIsAvailable(dto.getIsAvailable());
        }
        if (dto.getBiography() != null) {
            doctor.setBiography(dto.getBiography().trim());
        }

        doctor = doctorRepository.save(doctor);
        log.info("Updated Doctor profile credentials for doctor {}", doctor.getId());
        return getDoctorProfile(authentication);
    }

    // --- Helper Methods ---

    private void verifyDoctorPatientRelationship(Authentication authentication, Doctor requestingDoctor, UUID patientId) {
        if (requestingDoctor == null || patientId == null) {
            throw new AccessDeniedException("Access denied: Clinical relationship could not be verified.");
        }
        boolean hasClinicalRelationship =
                !appointmentRepository.findByDoctorIdAndPatientIdOrderByScheduledStartTimeDesc(requestingDoctor.getId(), patientId).isEmpty()
                || !consultationRepository.findByDoctorIdAndPatientIdOrderByConsultationDateDesc(requestingDoctor.getId(), patientId).isEmpty()
                || !prescriptionRepository.findByDoctorIdAndPatientIdOrderByPrescribedAtDesc(requestingDoctor.getId(), patientId).isEmpty()
                || !labReportRepository.findByDoctorIdAndPatientIdOrderByOrderedAtDesc(requestingDoctor.getId(), patientId).isEmpty();
        if (!hasClinicalRelationship) {
            throw new AccessDeniedException("Access denied: You do not have an established clinical relationship with this patient.");
        }
    }

    private void validateDoctorAccess(Authentication authentication, Doctor requestingDoctor, Doctor targetDoctor) {
        if (requestingDoctor == null || targetDoctor == null || !requestingDoctor.getId().equals(targetDoctor.getId())) {
            throw new AccessDeniedException("Access denied: You are not authorized to view or manage another doctor's clinical records.");
        }
    }

    private DoctorScheduleDto calculateDailySchedule(LocalDate date, List<Appointment> appointments) {
        LocalTime[] standardSlots = {
                LocalTime.of(9, 0), LocalTime.of(9, 30),
                LocalTime.of(10, 0), LocalTime.of(10, 30),
                LocalTime.of(11, 0), LocalTime.of(11, 30),
                LocalTime.of(12, 0), LocalTime.of(12, 30),
                LocalTime.of(14, 0), LocalTime.of(14, 30),
                LocalTime.of(15, 0), LocalTime.of(15, 30),
                LocalTime.of(16, 0), LocalTime.of(16, 30)
        };

        DateTimeFormatter dtf = DateTimeFormatter.ofPattern("hh:mm a");
        List<String> openSlots = new ArrayList<>();
        List<DoctorAppointmentDto> booked = new ArrayList<>();

        for (LocalTime slot : standardSlots) {
            OffsetDateTime slotStart = date.atTime(slot).atOffset(ZoneOffset.UTC);
            OffsetDateTime slotEnd = slotStart.plusMinutes(30);

            Optional<Appointment> match = appointments.stream()
                    .filter(a -> !"CANCELLED".equalsIgnoreCase(a.getStatus()))
                    .filter(a -> a.getScheduledStartTime().isBefore(slotEnd) && a.getScheduledEndTime().isAfter(slotStart))
                    .findFirst();

            if (match.isPresent()) {
                booked.add(DoctorAppointmentDto.fromEntity(match.get()));
            } else {
                openSlots.add(slot.format(dtf));
            }
        }

        return new DoctorScheduleDto(
                date,
                standardSlots.length,
                booked.size(),
                openSlots.size(),
                openSlots,
                booked
        );
    }
}
