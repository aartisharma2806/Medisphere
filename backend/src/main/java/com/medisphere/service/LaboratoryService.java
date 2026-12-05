package com.medisphere.service;

import com.medisphere.dto.*;
import com.medisphere.entity.*;
import com.medisphere.exception.ResourceNotFoundException;
import com.medisphere.repository.*;
import com.medisphere.security.UserPrincipal;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.security.core.Authentication;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.time.OffsetDateTime;
import java.time.ZoneOffset;
import java.util.*;
import java.util.stream.Collectors;

/**
 * Service managing Diagnostic Laboratory operations: test requests, specimen intake,
 * sample collection tracking, bench processing, result reporting, and quality control.
 */
@Service
public class LaboratoryService {

    private static final Logger log = LoggerFactory.getLogger(LaboratoryService.class);

    private final LabReportRepository labReportRepository;
    private final PatientRepository patientRepository;
    private final DoctorRepository doctorRepository;
    private final StaffRepository staffRepository;
    private final UserRepository userRepository;

    public LaboratoryService(
            LabReportRepository labReportRepository,
            PatientRepository patientRepository,
            DoctorRepository doctorRepository,
            StaffRepository staffRepository,
            UserRepository userRepository) {
        this.labReportRepository = labReportRepository;
        this.patientRepository = patientRepository;
        this.doctorRepository = doctorRepository;
        this.staffRepository = staffRepository;
        this.userRepository = userRepository;
    }

    /**
     * Aggregates real operational KPI metrics and queues for the Laboratory Dashboard.
     */
    @Transactional(readOnly = true)
    public LabDashboardStatsDto getDashboardOverview() {
        LocalDate today = LocalDate.now(ZoneOffset.UTC);
        OffsetDateTime startOfDay = today.atStartOfDay().atOffset(ZoneOffset.UTC);
        OffsetDateTime endOfDay = startOfDay.plusDays(1).minusNanos(1);

        long totalRequests = labReportRepository.count();
        long samplesAwaiting = labReportRepository.countBySampleStatus("PENDING_COLLECTION");
        long testsInProgress = labReportRepository.countByStatus("IN_PROGRESS");
        long reportsCompleted = labReportRepository.countByStatus("COMPLETED");
        long criticalFlags = labReportRepository.countByIsAbnormalTrue();

        // Today's requests or recent 10
        List<LabReport> todayList = labReportRepository.findByOrderedAtBetweenOrderByOrderedAtDesc(startOfDay, endOfDay);
        if (todayList.isEmpty()) {
            todayList = labReportRepository.findTop10ByOrderByOrderedAtDesc();
        }
        List<LabReportResponseDto> todayRequests = todayList.stream()
                .map(LabReportResponseDto::fromEntity)
                .collect(Collectors.toList());

        // Pending collection queue
        List<LabReport> pendingSamples = labReportRepository.findBySampleStatusOrderByOrderedAtDesc("PENDING_COLLECTION");
        List<LabReportResponseDto> pendingCollection = pendingSamples.stream()
                .limit(10)
                .map(LabReportResponseDto::fromEntity)
                .collect(Collectors.toList());

        // Recently completed reports
        List<LabReport> completed = labReportRepository.findTop10ByStatusOrderByCompletedAtDesc("COMPLETED");
        List<LabReportResponseDto> recentlyCompleted = completed.stream()
                .map(LabReportResponseDto::fromEntity)
                .collect(Collectors.toList());

        LabDashboardStatsDto dto = new LabDashboardStatsDto();
        dto.setTotalRequests(totalRequests);
        dto.setSamplesAwaitingCollection(samplesAwaiting);
        dto.setTestsInProgress(testsInProgress);
        dto.setReportsCompleted(reportsCompleted);
        dto.setCriticalFlags(criticalFlags);
        dto.setTodayRequests(todayRequests);
        dto.setPendingCollection(pendingCollection);
        dto.setRecentlyCompleted(recentlyCompleted);

        return dto;
    }

    /**
     * Searches and filters all test requests.
     */
    @Transactional(readOnly = true)
    public List<LabReportResponseDto> getTestRequests(String status, String category, String search) {
        String cleanStatus = (status != null && !status.trim().isBlank() && !"ALL".equalsIgnoreCase(status))
                ? status.trim().toUpperCase()
                : null;
        String cleanCategory = (category != null && !category.trim().isBlank() && !"ALL".equalsIgnoreCase(category))
                ? category.trim()
                : null;
        String cleanSearch = (search != null && !search.trim().isBlank()) ? search.trim() : null;

        List<LabReport> list = labReportRepository.searchAllLabReports(cleanStatus, cleanCategory, cleanSearch);
        return list.stream().map(LabReportResponseDto::fromEntity).collect(Collectors.toList());
    }

    /**
     * Retrieves single test order details.
     */
    @Transactional(readOnly = true)
    public LabReportResponseDto getTestRequestById(UUID id) {
        LabReport report = labReportRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("LabReport", "id", id));
        return LabReportResponseDto.fromEntity(report);
    }

    /**
     * Logs a new incoming test request. Requires valid existing patient and ordering doctor records.
     */
    @Transactional
    public LabReportResponseDto createTestRequest(CreateTestRequestDto dto) {
        if (dto.getPatientId() == null) {
            throw new IllegalArgumentException("Patient ID is required.");
        }
        if (dto.getDoctorId() == null) {
            throw new IllegalArgumentException("Ordering Doctor ID is required.");
        }
        if (dto.getTestName() == null || dto.getTestName().trim().isBlank()) {
            throw new IllegalArgumentException("Test name is required.");
        }

        Patient patient = patientRepository.findById(dto.getPatientId())
                .orElseThrow(() -> new ResourceNotFoundException("Patient", "id", dto.getPatientId()));

        Doctor doctor = doctorRepository.findById(dto.getDoctorId())
                .orElseThrow(() -> new ResourceNotFoundException("Doctor", "id", dto.getDoctorId()));
        if (!isDoctorAccountActive(doctor)) {
            throw new IllegalStateException("Selected ordering doctor is inactive or no longer assigned the DOCTOR role.");
        }

        LabReport report = new LabReport();
        report.setPatient(patient);
        report.setDoctor(doctor);
        report.setTestName(dto.getTestName().trim());
        report.setCategory(dto.getCategory() != null && !dto.getCategory().isBlank() ? dto.getCategory().trim() : "General Diagnostic");
        report.setSpecimenType(dto.getSpecimenType() != null && !dto.getSpecimenType().isBlank() ? dto.getSpecimenType().trim() : "Blood");
        report.setPriority(dto.getPriority() != null && !dto.getPriority().isBlank() ? dto.getPriority().trim().toUpperCase() : "ROUTINE");
        report.setStatus("ORDERED");
        report.setSampleStatus("PENDING_COLLECTION");
        report.setOrderedAt(OffsetDateTime.now(ZoneOffset.UTC));
        report.setNotes(dto.getNotes() != null && !dto.getNotes().isBlank() ? dto.getNotes().trim() : null);

        report = labReportRepository.save(report);
        log.info("Created lab test request {} for patient {} ordered by doctor {}", report.getId(), patient.getId(), doctor.getId());
        return LabReportResponseDto.fromEntity(report);
    }

    /**
     * Records specimen sample collection.
     */
    @Transactional
    public LabReportResponseDto collectSample(UUID testId, SampleCollectionDto dto) {
        LabReport report = labReportRepository.findById(testId)
                .orElseThrow(() -> new ResourceNotFoundException("LabReport", "id", testId));

        if (isFinalizedOrCompleted(report)) {
            throw new IllegalStateException("Cannot collect specimen for a completed or finalized laboratory report.");
        }
        if ("CANCELLED".equalsIgnoreCase(report.getStatus())) {
            throw new IllegalStateException("Cannot collect specimen for a cancelled test order.");
        }
        if ("REJECTED".equalsIgnoreCase(report.getSampleStatus())) {
            throw new IllegalStateException("Cannot collect a previously rejected specimen. Please log a new test order.");
        }
        if ("COLLECTED".equalsIgnoreCase(report.getSampleStatus())) {
            throw new IllegalStateException("Sample has already been collected for this test order.");
        }
        if (!"ORDERED".equalsIgnoreCase(report.getStatus())) {
            throw new IllegalStateException("Specimen collection is only allowed for test orders in ORDERED state.");
        }

        String barcode = (dto.getSampleBarcode() != null && !dto.getSampleBarcode().trim().isBlank())
                ? dto.getSampleBarcode().trim().toUpperCase()
                : "SMP-" + System.currentTimeMillis() % 1000000;

        report.setSampleBarcode(barcode);
        report.setSampleStatus("COLLECTED");
        report.setStatus("SAMPLE_COLLECTED");
        report.setSampleCollectedAt(OffsetDateTime.now(ZoneOffset.UTC));
        report.setSampleCollectedBy(dto.getCollectedBy() != null ? dto.getCollectedBy().trim() : "Laboratory Staff");
        if (dto.getSpecimenType() != null && !dto.getSpecimenType().isBlank()) {
            report.setSpecimenType(dto.getSpecimenType().trim());
        }
        if (dto.getNotes() != null && !dto.getNotes().isBlank()) {
            String combinedNotes = (report.getNotes() != null ? report.getNotes() + " | " : "") + "Sample Notes: " + dto.getNotes().trim();
            report.setNotes(combinedNotes);
        }

        report = labReportRepository.save(report);
        log.info("Recorded sample collection {} with barcode {} for test {}", report.getId(), barcode, testId);
        return LabReportResponseDto.fromEntity(report);
    }

    /**
     * Records specimen sample rejection.
     */
    @Transactional
    public LabReportResponseDto rejectSample(UUID testId, SampleRejectionDto dto) {
        LabReport report = labReportRepository.findById(testId)
                .orElseThrow(() -> new ResourceNotFoundException("LabReport", "id", testId));

        if (isFinalizedOrCompleted(report)) {
            throw new IllegalStateException("Cannot reject specimen for an already completed or finalized laboratory report.");
        }
        if ("CANCELLED".equalsIgnoreCase(report.getStatus())) {
            throw new IllegalStateException("Cannot reject specimen because test order is already cancelled.");
        }
        if ("REJECTED".equalsIgnoreCase(report.getSampleStatus())) {
            throw new IllegalStateException("Specimen sample has already been rejected.");
        }

        report.setSampleStatus("REJECTED");
        report.setStatus("CANCELLED");
        report.setSampleRejectionReason(dto.getReason() != null ? dto.getReason().trim() : "Specimen unsuitable for analysis");
        if (dto.getNotes() != null && !dto.getNotes().isBlank()) {
            String combinedNotes = (report.getNotes() != null ? report.getNotes() + " | " : "") + "Rejection: " + dto.getNotes().trim();
            report.setNotes(combinedNotes);
        }

        report = labReportRepository.save(report);
        log.info("Rejected sample for test {} with reason: {}", testId, report.getSampleRejectionReason());
        return LabReportResponseDto.fromEntity(report);
    }

    /**
     * Moves a test from collected to in-progress analysis.
     */
    @Transactional
    public LabReportResponseDto startTestAnalysis(UUID testId) {
        LabReport report = labReportRepository.findById(testId)
                .orElseThrow(() -> new ResourceNotFoundException("LabReport", "id", testId));

        if (isFinalizedOrCompleted(report)) {
            throw new IllegalStateException("Cannot restart analysis on a completed or finalized laboratory report.");
        }
        if ("CANCELLED".equalsIgnoreCase(report.getStatus()) || "REJECTED".equalsIgnoreCase(report.getSampleStatus())) {
            throw new IllegalStateException("Cannot start analysis for a cancelled or rejected specimen test order.");
        }
        if (!"COLLECTED".equalsIgnoreCase(report.getSampleStatus())) {
            throw new IllegalStateException("Cannot start laboratory analysis until the specimen sample has been collected.");
        }
        if ("IN_PROGRESS".equalsIgnoreCase(report.getStatus())) {
            throw new IllegalStateException("Laboratory analysis is already in progress for this test order.");
        }
        if (!"SAMPLE_COLLECTED".equalsIgnoreCase(report.getStatus())) {
            throw new IllegalStateException("Test analysis can only start from SAMPLE_COLLECTED status.");
        }

        report.setStatus("IN_PROGRESS");
        report = labReportRepository.save(report);
        log.info("Started analysis for test {}", testId);
        return LabReportResponseDto.fromEntity(report);
    }

    /**
     * Records diagnostic findings, parameter observations, reference intervals, and draft/final status.
     */
    @Transactional
    public LabReportResponseDto recordTestResults(UUID testId, EnterTestResultsDto dto) {
        return recordTestResults(testId, dto, null);
    }

    /**
     * Records diagnostic findings, parameter observations, reference intervals, and draft/final status.
     */
    @Transactional
    public LabReportResponseDto recordTestResults(UUID testId, EnterTestResultsDto dto, Authentication authentication) {
        LabReport report = labReportRepository.findById(testId)
                .orElseThrow(() -> new ResourceNotFoundException("LabReport", "id", testId));

        // Prevent modification to completed/locked/finalized reports
        if (isFinalizedOrCompleted(report)) {
            throw new IllegalStateException("Completed or finalized laboratory reports cannot be altered.");
        }
        if ("CANCELLED".equalsIgnoreCase(report.getStatus()) || "REJECTED".equalsIgnoreCase(report.getSampleStatus())) {
            throw new IllegalStateException("Cannot record test results for a cancelled or rejected specimen test order.");
        }
        if (!"COLLECTED".equalsIgnoreCase(report.getSampleStatus())) {
            throw new IllegalStateException("Cannot record test results before specimen sample collection is recorded.");
        }

        if (dto.getResultSummary() != null && !dto.getResultSummary().isBlank()) {
            report.setResultSummary(dto.getResultSummary().trim());
        }
        if (dto.getNormalRange() != null && !dto.getNormalRange().isBlank()) {
            report.setNormalRange(dto.getNormalRange().trim());
        }
        if (dto.getIsAbnormal() != null) {
            report.setIsAbnormal(dto.getIsAbnormal());
        }
        if (dto.getTechnicianNotes() != null) {
            report.setTechnicianNotes(dto.getTechnicianNotes().trim());
        }

        if (Boolean.TRUE.equals(dto.getFinalizeReport())) {
            if (report.getResultSummary() == null || report.getResultSummary().trim().isBlank()) {
                throw new IllegalStateException("Diagnostic result findings must be recorded before finalizing the report.");
            }
            report.setStatus("COMPLETED");
            report.setCompletedAt(OffsetDateTime.now(ZoneOffset.UTC));
            report.setFinalizedAt(OffsetDateTime.now(ZoneOffset.UTC));
            report.setFinalizedBy(resolveSignerName(null, authentication));
        } else if ("SAMPLE_COLLECTED".equalsIgnoreCase(report.getStatus())) {
            report.setStatus("IN_PROGRESS");
        }

        report = labReportRepository.save(report);
        log.info("Saved test results for test {} (status: {})", testId, report.getStatus());
        return LabReportResponseDto.fromEntity(report);
    }

    /**
     * Finalizes and locks a completed test report.
     */
    @Transactional
    public LabReportResponseDto finalizeReport(UUID testId, String finalizedBy) {
        return finalizeReport(testId, finalizedBy, null);
    }

    /**
     * Finalizes and locks a completed test report using verified caller identity when signer name is omitted.
     */
    @Transactional
    public LabReportResponseDto finalizeReport(UUID testId, String finalizedBy, Authentication authentication) {
        LabReport report = labReportRepository.findById(testId)
                .orElseThrow(() -> new ResourceNotFoundException("LabReport", "id", testId));

        if ("CANCELLED".equalsIgnoreCase(report.getStatus()) || "REJECTED".equalsIgnoreCase(report.getSampleStatus())) {
            throw new IllegalStateException("Cannot finalize a cancelled or rejected laboratory test order.");
        }
        if (!"COLLECTED".equalsIgnoreCase(report.getSampleStatus())) {
            throw new IllegalStateException("Cannot finalize a laboratory report without a collected specimen sample.");
        }
        if (report.getFinalizedAt() != null || "VERIFIED".equalsIgnoreCase(report.getStatus())) {
            throw new IllegalStateException("Laboratory report has already been finalized.");
        }
        if (report.getResultSummary() == null || report.getResultSummary().trim().isBlank()) {
            throw new IllegalStateException("Diagnostic result findings must be recorded before finalizing the report.");
        }

        OffsetDateTime now = OffsetDateTime.now(ZoneOffset.UTC);
        report.setStatus("COMPLETED");
        if (report.getCompletedAt() == null) {
            report.setCompletedAt(now);
        }
        report.setFinalizedAt(now);
        report.setFinalizedBy(resolveSignerName(finalizedBy, authentication));

        report = labReportRepository.save(report);
        log.info("Finalized laboratory report {} by {}", testId, report.getFinalizedBy());
        return LabReportResponseDto.fromEntity(report);
    }

    private String resolveSignerName(String requestedSigner, Authentication authentication) {
        if (requestedSigner != null && !requestedSigner.trim().isBlank()) {
            return requestedSigner.trim();
        }
        if (authentication != null) {
            try {
                UUID userId = UserPrincipal.getUserId(authentication);
                Optional<User> userOpt = userRepository.findById(userId);
                if (userOpt.isPresent()) {
                    User u = userOpt.get();
                    String full = ((u.getFirstName() != null ? u.getFirstName() : "") + " "
                            + (u.getLastName() != null ? u.getLastName() : "")).trim();
                    if (!full.isBlank()) {
                        return full;
                    }
                    if (u.getEmail() != null && !u.getEmail().isBlank()) {
                        return u.getEmail().trim();
                    }
                }
            } catch (Exception ignored) {
                // Fall through to claim email / generic fallback below
            }
            String email = UserPrincipal.getEmail(authentication);
            if (email != null && !email.isBlank()) {
                return email.trim();
            }
        }
        return "Authorized Laboratory Staff";
    }

    private boolean isFinalizedOrCompleted(LabReport report) {
        if (report == null) {
            return false;
        }
        String status = report.getStatus() != null ? report.getStatus().trim().toUpperCase() : "";
        return "COMPLETED".equals(status) || "VERIFIED".equals(status) || report.getFinalizedAt() != null;
    }

    /**
     * Retrieves completed and verified laboratory reports.
     */
    @Transactional(readOnly = true)
    public List<LabReportResponseDto> getCompletedReports(String search) {
        List<LabReport> list = labReportRepository.searchAllLabReports("COMPLETED", null, search);
        return list.stream().map(LabReportResponseDto::fromEntity).collect(Collectors.toList());
    }

    /**
     * Retrieves patient directory scoped strictly to lab patient histories.
     */
    @Transactional(readOnly = true)
    public List<LabPatientSummaryDto> getLabPatients(String search) {
        String cleanSearch = (search != null && !search.trim().isBlank()) ? search.trim() : null;
        List<Patient> patients = labReportRepository.findDistinctPatientsWithLabReports(cleanSearch);

        return patients.stream().map(p -> {
            List<LabReport> pReports = labReportRepository.findByPatientIdOrderByOrderedAtDesc(p.getId());
            OffsetDateTime lastTest = pReports.isEmpty() ? null : pReports.get(0).getOrderedAt();
            return LabPatientSummaryDto.fromEntity(p, pReports.size(), lastTest);
        }).collect(Collectors.toList());
    }

    /**
     * Lists registered patients selectable when logging a diagnostic test order.
     */
    @Transactional(readOnly = true)
    public List<LabPatientSummaryDto> getOrderablePatients(String search) {
        String cleanSearch = (search != null && !search.trim().isBlank()) ? search.trim() : null;
        List<Patient> patients = cleanSearch != null
                ? patientRepository.searchPatients(cleanSearch)
                : patientRepository.findAll();
        return patients.stream()
                .map(p -> LabPatientSummaryDto.fromEntity(p, 0, null))
                .collect(Collectors.toList());
    }

    /**
     * Lists registered doctors selectable as the ordering physician when logging a test request.
     */
    @Transactional(readOnly = true)
    public List<Map<String, Object>> getOrderableDoctors() {
        return doctorRepository.findAll().stream()
                .filter(this::isDoctorAccountActive)
                .map(d -> {
                    Map<String, Object> item = new LinkedHashMap<>();
                    item.put("id", d.getId());
                    item.put("specialization", d.getSpecialization());
                    item.put("licenseNumber", d.getLicenseNumber());
                    String docName = "Dr. Practitioner";
                    if (d.getUser() != null) {
                        docName = "Dr. " + (d.getUser().getFirstName() + " " +
                                (d.getUser().getLastName() != null ? d.getUser().getLastName() : "")).trim();
                    }
                    item.put("fullName", docName);
                    return item;
                }).collect(Collectors.toList());
    }

    private boolean isDoctorAccountActive(Doctor doctor) {
        if (doctor == null || doctor.getUser() == null || Boolean.FALSE.equals(doctor.getUser().getIsActive())
                || doctor.getUser().getRole() != UserRole.DOCTOR) {
            return false;
        }
        return staffRepository.findByUserId(doctor.getUser().getId())
                .map(staff -> !Boolean.FALSE.equals(staff.getIsActive()) && staff.getRole() == UserRole.DOCTOR)
                .orElse(true);
    }

    /**
     * Retrieves full lab diagnostic history for a specific patient.
     */
    @Transactional(readOnly = true)
    public List<LabReportResponseDto> getPatientLabHistory(UUID patientId) {
        List<LabReport> list = labReportRepository.findByPatientIdOrderByOrderedAtDesc(patientId);
        return list.stream().map(LabReportResponseDto::fromEntity).collect(Collectors.toList());
    }

    /**
     * Generates active laboratory operational notifications.
     */
    @Transactional(readOnly = true)
    public List<LabNotificationDto> getNotifications() {
        List<LabNotificationDto> notifs = new ArrayList<>();

        long pendingColl = labReportRepository.countBySampleStatus("PENDING_COLLECTION");
        if (pendingColl > 0) {
            notifs.add(new LabNotificationDto(
                    UUID.randomUUID(),
                    "Specimens Awaiting Collection",
                    pendingColl + " patient specimen(s) are awaiting phlebotomy intake in the collection queue.",
                    "WARNING",
                    "SAMPLE",
                    OffsetDateTime.now(ZoneOffset.UTC),
                    false
            ));
        }

        long abnormalCount = labReportRepository.countByIsAbnormalTrue();
        if (abnormalCount > 0) {
            notifs.add(new LabNotificationDto(
                    UUID.randomUUID(),
                    "Critical Diagnostic Flags",
                    abnormalCount + " test result(s) have abnormal critical parameter flags requiring physician notification.",
                    "DANGER",
                    "CRITICAL",
                    OffsetDateTime.now(ZoneOffset.UTC),
                    false
            ));
        }

        long inProgress = labReportRepository.countByStatus("IN_PROGRESS");
        if (inProgress > 0) {
            notifs.add(new LabNotificationDto(
                    UUID.randomUUID(),
                    "Tests Under Active Processing",
                    inProgress + " diagnostic analysis task(s) currently active on analyzer benches.",
                    "INFO",
                    "RESULT",
                    OffsetDateTime.now(ZoneOffset.UTC),
                    false
            ));
        }

        return notifs;
    }

    /**
     * Retrieves staff profile for the logged in laboratory technician.
     */
    @Transactional(readOnly = true)
    public LabStaffProfileDto getStaffProfile(Authentication authentication) {
        UUID userId = UserPrincipal.getUserId(authentication);
        Staff staff = staffRepository.findByUserId(userId)
                .orElseThrow(() -> new ResourceNotFoundException("Laboratory staff profile", "userId", userId));

        return toLabStaffProfileDto(staff, UserPrincipal.getEmail(authentication));
    }

    /**
     * Updates laboratory technician profile settings.
     * Fails with 404 when no persisted staff record exists rather than succeeding silently.
     */
    @Transactional
    public LabStaffProfileDto updateStaffProfile(Authentication authentication, LabStaffProfileDto dto) {
        UUID userId = UserPrincipal.getUserId(authentication);
        Staff staff = staffRepository.findByUserId(userId)
                .orElseThrow(() -> new ResourceNotFoundException("Laboratory staff profile", "userId", userId));

        User user = staff.getUser();
        if (user != null) {
            String cleanFirst = dto.getFirstName() != null ? dto.getFirstName().trim() : "";
            String cleanLast = dto.getLastName() != null ? dto.getLastName().trim() : "";
            if (!cleanFirst.isBlank() || !cleanLast.isBlank()) {
                if (!cleanFirst.isBlank()) {
                    user.setFirstName(cleanFirst);
                }
                user.setLastName(cleanLast);
            } else if (dto.getFullName() != null && !dto.getFullName().isBlank()) {
                String[] parts = dto.getFullName().trim().split("\\s+", 2);
                user.setFirstName(parts[0]);
                user.setLastName(parts.length > 1 ? parts[1] : "");
            }

            if (dto.getPhoneNumber() != null) {
                user.setPhoneNumber(dto.getPhoneNumber().trim());
            }
            user.setUpdatedAt(OffsetDateTime.now(ZoneOffset.UTC));
            userRepository.save(user);
        }

        if (dto.getDepartment() != null && !dto.getDepartment().isBlank()) {
            staff.setDepartment(dto.getDepartment().trim());
        }
        if (dto.getNotes() != null) {
            staff.setNotes(dto.getNotes().trim());
        }
        staff.setUpdatedAt(OffsetDateTime.now(ZoneOffset.UTC));
        staff = staffRepository.save(staff);

        return toLabStaffProfileDto(staff, UserPrincipal.getEmail(authentication));
    }

    private LabStaffProfileDto toLabStaffProfileDto(Staff staff, String authEmail) {
        LabStaffProfileDto dto = new LabStaffProfileDto();
        dto.setId(staff.getId());
        dto.setStaffId(staff.getStaffId());
        dto.setDepartment(staff.getDepartment());
        dto.setRole(staff.getRole() != null ? staff.getRole().name() : UserRole.LABORATORY_STAFF.name());
        dto.setIsActive(staff.getIsActive());
        dto.setNotes(staff.getNotes());
        if (staff.getUser() != null) {
            User u = staff.getUser();
            dto.setFirstName(u.getFirstName());
            dto.setLastName(u.getLastName());
            dto.setFullName(((u.getFirstName() != null ? u.getFirstName() : "") + " "
                    + (u.getLastName() != null ? u.getLastName() : "")).trim());
            dto.setEmail(u.getEmail() != null ? u.getEmail() : authEmail);
            dto.setPhoneNumber(u.getPhoneNumber());
        } else {
            dto.setEmail(authEmail);
        }
        return dto;
    }
}
