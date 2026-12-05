package com.medisphere.controller;

import com.medisphere.dto.*;
import com.medisphere.service.DoctorService;
import jakarta.validation.Valid;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDate;
import java.util.List;
import java.util.Map;
import java.util.UUID;

/**
 * REST Controller for Doctor clinical workspace operations, appointments,
 * consultations, digital prescriptions, patient directories, diagnostic lab reports, and schedules.
 * Requires ROLE_DOCTOR or ROLE_ADMIN.
 */
@RestController
@RequestMapping("/api/doctor")
@PreAuthorize("hasAnyRole('DOCTOR', 'ADMIN')")
public class DoctorController {

    private final DoctorService doctorService;

    public DoctorController(DoctorService doctorService) {
        this.doctorService = doctorService;
    }

    /**
     * Aggregated KPI metrics, today's schedule, upcoming consultations, and recent activity feeds.
     */
    @GetMapping("/dashboard")
    public ResponseEntity<ApiResponseDto<DoctorDashboardDto>> getDashboardOverview(Authentication authentication) {
        DoctorDashboardDto overview = doctorService.getDashboardOverview(authentication);
        return ResponseEntity.ok(ApiResponseDto.success("Doctor clinical workspace overview fetched", overview));
    }

    /**
     * Searches and filters appointments scoped to the authenticated doctor.
     */
    @GetMapping("/appointments")
    public ResponseEntity<ApiResponseDto<List<DoctorAppointmentDto>>> getAppointments(
            Authentication authentication,
            @RequestParam(required = false) String search,
            @RequestParam(required = false) String status,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate date) {
        List<DoctorAppointmentDto> appts = doctorService.getAppointments(authentication, search, status, date);
        return ResponseEntity.ok(ApiResponseDto.success("Appointments fetched successfully", appts));
    }

    /**
     * Retrieves single appointment details.
     */
    @GetMapping("/appointments/{id}")
    public ResponseEntity<ApiResponseDto<DoctorAppointmentDto>> getAppointmentById(
            Authentication authentication,
            @PathVariable UUID id) {
        DoctorAppointmentDto appt = doctorService.getAppointmentById(authentication, id);
        return ResponseEntity.ok(ApiResponseDto.success("Appointment details fetched successfully", appt));
    }

    /**
     * Updates an appointment's status (e.g. IN_PROGRESS, COMPLETED, CANCELLED).
     */
    @PatchMapping("/appointments/{id}/status")
    public ResponseEntity<ApiResponseDto<DoctorAppointmentDto>> updateAppointmentStatus(
            Authentication authentication,
            @PathVariable UUID id,
            @RequestBody Map<String, String> payload) {
        String newStatus = payload.get("status");
        if (newStatus == null || newStatus.isBlank()) {
            throw new IllegalArgumentException("Field 'status' is required.");
        }
        DoctorAppointmentDto updated = doctorService.updateAppointmentStatus(authentication, id, newStatus);
        return ResponseEntity.ok(ApiResponseDto.success("Appointment status updated to " + newStatus, updated));
    }

    /**
     * Directory of patients assigned to or treated by the authenticated doctor.
     */
    @GetMapping("/patients")
    public ResponseEntity<ApiResponseDto<List<DoctorPatientSummaryDto>>> getAssignedPatients(
            Authentication authentication,
            @RequestParam(required = false) String search) {
        List<DoctorPatientSummaryDto> patients = doctorService.getAssignedPatients(authentication, search);
        return ResponseEntity.ok(ApiResponseDto.success("Assigned patient directory fetched", patients));
    }

    /**
     * Full clinical details, past medical encounters, and prescriptions for a patient.
     */
    @GetMapping("/patients/{id}")
    public ResponseEntity<ApiResponseDto<DoctorPatientDetailsDto>> getPatientDetails(
            Authentication authentication,
            @PathVariable UUID id) {
        DoctorPatientDetailsDto details = doctorService.getPatientDetails(authentication, id);
        return ResponseEntity.ok(ApiResponseDto.success("Clinical patient record retrieved", details));
    }

    /**
     * Records or updates a clinical consultation (notes, diagnosis, treatment, follow-up).
     */
    @PostMapping("/consultations")
    public ResponseEntity<ApiResponseDto<ConsultationResponseDto>> saveConsultation(
            Authentication authentication,
            @Valid @RequestBody ConsultationRequestDto dto) {
        ConsultationResponseDto saved = doctorService.saveConsultation(authentication, dto);
        return ResponseEntity.ok(ApiResponseDto.success("Consultation saved successfully", saved));
    }

    /**
     * Retrieves consultation history.
     */
    @GetMapping("/consultations")
    public ResponseEntity<ApiResponseDto<List<ConsultationResponseDto>>> getConsultations(
            Authentication authentication,
            @RequestParam(required = false) UUID patientId,
            @RequestParam(required = false) String search) {
        List<ConsultationResponseDto> list = doctorService.getConsultations(authentication, patientId, search);
        return ResponseEntity.ok(ApiResponseDto.success("Consultations fetched successfully", list));
    }

    /**
     * Issues a digital prescription for a patient.
     */
    @PostMapping("/prescriptions")
    public ResponseEntity<ApiResponseDto<PrescriptionResponseDto>> createPrescription(
            Authentication authentication,
            @Valid @RequestBody PrescriptionRequestDto dto) {
        PrescriptionResponseDto saved = doctorService.createPrescription(authentication, dto);
        return ResponseEntity.ok(ApiResponseDto.success("Prescription issued successfully", saved));
    }

    /**
     * Retrieves prescription history.
     */
    @GetMapping("/prescriptions")
    public ResponseEntity<ApiResponseDto<List<PrescriptionResponseDto>>> getPrescriptions(
            Authentication authentication,
            @RequestParam(required = false) UUID patientId,
            @RequestParam(required = false) String search) {
        List<PrescriptionResponseDto> list = doctorService.getPrescriptions(authentication, patientId, search);
        return ResponseEntity.ok(ApiResponseDto.success("Prescriptions retrieved successfully", list));
    }

    /**
     * Retrieves diagnostic laboratory reports (read-only for doctors).
     */
    @GetMapping("/lab-reports")
    public ResponseEntity<ApiResponseDto<List<LabReportResponseDto>>> getLabReports(
            Authentication authentication,
            @RequestParam(required = false) UUID patientId,
            @RequestParam(required = false) String status,
            @RequestParam(required = false) String search) {
        List<LabReportResponseDto> list = doctorService.getLabReports(authentication, patientId, status, search);
        return ResponseEntity.ok(ApiResponseDto.success("Diagnostic lab reports retrieved", list));
    }

    /**
     * Retrieves doctor's daily consultation schedule and slot availability.
     */
    @GetMapping("/schedule")
    public ResponseEntity<ApiResponseDto<DoctorScheduleDto>> getSchedule(
            Authentication authentication,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate date) {
        DoctorScheduleDto schedule = doctorService.getDoctorSchedule(authentication, date);
        return ResponseEntity.ok(ApiResponseDto.success("Doctor schedule retrieved", schedule));
    }

    /**
     * Generates active notifications and clinical alerts for the doctor.
     */
    @GetMapping("/notifications")
    public ResponseEntity<ApiResponseDto<List<DoctorNotificationDto>>> getNotifications(Authentication authentication) {
        List<DoctorNotificationDto> notifs = doctorService.getNotifications(authentication);
        return ResponseEntity.ok(ApiResponseDto.success("Doctor notifications retrieved", notifs));
    }

    /**
     * Retrieves doctor profile and credentials.
     */
    @GetMapping("/profile")
    public ResponseEntity<ApiResponseDto<DoctorProfileDto>> getProfile(Authentication authentication) {
        DoctorProfileDto profile = doctorService.getDoctorProfile(authentication);
        return ResponseEntity.ok(ApiResponseDto.success("Doctor profile fetched", profile));
    }

    /**
     * Updates doctor credentials and availability preferences.
     */
    @PutMapping("/profile")
    public ResponseEntity<ApiResponseDto<DoctorProfileDto>> updateProfile(
            Authentication authentication,
            @Valid @RequestBody UpdateDoctorProfileDto dto) {
        DoctorProfileDto updated = doctorService.updateDoctorProfile(authentication, dto);
        return ResponseEntity.ok(ApiResponseDto.success("Doctor profile updated successfully", updated));
    }
}
