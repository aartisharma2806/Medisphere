package com.medisphere.controller;

import com.medisphere.dto.*;
import com.medisphere.service.PatientService;
import com.medisphere.service.ReceptionistService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDate;
import java.util.List;
import java.util.Map;
import java.util.UUID;

import com.medisphere.entity.StaffInvitationStatus;
import com.medisphere.entity.UserRole;
import com.medisphere.service.StaffService;

/**
 * REST Controller for Reception Desk, Patient Intake, Staff Administration, and OPD Dispatch.
 * Requires ROLE_RECEPTIONIST or ROLE_ADMIN authority.
 */
@RestController
@RequestMapping("/api/receptionist")
@PreAuthorize("hasAnyRole('RECEPTIONIST', 'ADMIN')")
public class ReceptionistController {

    private final ReceptionistService receptionistService;
    private final PatientService patientService;
    private final StaffService staffService;

    public ReceptionistController(
            ReceptionistService receptionistService,
            PatientService patientService,
            StaffService staffService) {
        this.receptionistService = receptionistService;
        this.patientService = patientService;
        this.staffService = staffService;
    }

    @GetMapping("/dashboard")
    public ResponseEntity<ApiResponseDto<ReceptionistDashboardDto>> getDashboardOverview() {
        ReceptionistDashboardDto stats = receptionistService.getDashboardOverview();
        return ResponseEntity.ok(ApiResponseDto.success("Receptionist workspace overview fetched", stats));
    }

    @GetMapping("/patients")
    public ResponseEntity<ApiResponseDto<List<PatientResponseDto>>> searchPatients(
            @RequestParam(required = false) String query) {
        List<PatientResponseDto> patients = patientService.searchPatients(query);
        return ResponseEntity.ok(ApiResponseDto.success("Patients fetched successfully", patients));
    }

    @PostMapping("/patients/check-duplicates")
    public ResponseEntity<ApiResponseDto<List<PatientResponseDto>>> checkDuplicates(
            @RequestBody Map<String, String> payload) {
        String email = payload.get("email");
        String phone = payload.get("phone");
        List<PatientResponseDto> duplicates = patientService.checkDuplicates(email, phone);
        return ResponseEntity.ok(ApiResponseDto.success("Duplicate check completed", duplicates));
    }

    @PostMapping("/patients")
    public ResponseEntity<ApiResponseDto<PatientResponseDto>> registerPatient(
            @Valid @RequestBody PatientRegistrationRequestDto requestDto) {
        PatientResponseDto registered = patientService.registerPatient(requestDto);
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponseDto.success("Patient registered successfully with ID " + registered.getPatientCode(), registered));
    }

    @GetMapping("/patients/{id}")
    public ResponseEntity<ApiResponseDto<PatientResponseDto>> getPatientById(@PathVariable UUID id) {
        PatientResponseDto patient = patientService.getPatientById(id);
        return ResponseEntity.ok(ApiResponseDto.success("Patient details fetched successfully", patient));
    }

    @PutMapping("/patients/{id}")
    public ResponseEntity<ApiResponseDto<PatientResponseDto>> updatePatientDemographics(
            @PathVariable UUID id,
            @Valid @RequestBody UpdatePatientDto updateDto) {
        PatientResponseDto updated = patientService.updatePatientDemographics(id, updateDto);
        return ResponseEntity.ok(ApiResponseDto.success("Patient demographics updated successfully", updated));
    }

    @GetMapping("/doctors/availability")
    public ResponseEntity<ApiResponseDto<List<DoctorAvailabilityDto>>> getDoctorAvailability(
            @RequestParam(required = false) String date,
            @RequestParam(required = false) String department) {
        LocalDate queryDate = (date != null && !date.isBlank()) ? LocalDate.parse(date) : LocalDate.now();
        List<DoctorAvailabilityDto> list = receptionistService.getDoctorAvailability(queryDate, department);
        return ResponseEntity.ok(ApiResponseDto.success("Doctor availability schedule fetched", list));
    }

    @GetMapping("/appointments")
    public ResponseEntity<ApiResponseDto<List<AppointmentResponseDto>>> getAppointments(
            @RequestParam(required = false) String search,
            @RequestParam(required = false) UUID doctorId,
            @RequestParam(required = false) String status,
            @RequestParam(required = false) String date) {
        LocalDate queryDate = (date != null && !date.isBlank()) ? LocalDate.parse(date) : null;
        List<AppointmentResponseDto> appointments = receptionistService.getAppointments(search, doctorId, status, queryDate);
        return ResponseEntity.ok(ApiResponseDto.success("Appointments fetched successfully", appointments));
    }

    @GetMapping("/appointments/{id}")
    public ResponseEntity<ApiResponseDto<AppointmentResponseDto>> getAppointmentById(@PathVariable UUID id) {
        AppointmentResponseDto appt = receptionistService.getAppointmentById(id);
        return ResponseEntity.ok(ApiResponseDto.success("Appointment fetched successfully", appt));
    }

    @PutMapping("/appointments/{id}/reschedule")
    public ResponseEntity<ApiResponseDto<AppointmentResponseDto>> rescheduleAppointment(
            @PathVariable UUID id,
            @Valid @RequestBody RescheduleAppointmentDto rescheduleDto) {
        AppointmentResponseDto rescheduled = receptionistService.rescheduleAppointment(id, rescheduleDto);
        return ResponseEntity.ok(ApiResponseDto.success("Appointment rescheduled successfully", rescheduled));
    }

    @PutMapping("/appointments/{id}/status")
    public ResponseEntity<ApiResponseDto<AppointmentResponseDto>> updateAppointmentStatus(
            @PathVariable UUID id,
            @Valid @RequestBody UpdateAppointmentStatusDto statusDto) {
        AppointmentResponseDto updated = receptionistService.updateAppointmentStatus(id, statusDto.getStatus());
        return ResponseEntity.ok(ApiResponseDto.success("Appointment status updated to " + updated.getStatus(), updated));
    }

    @PutMapping("/appointments/{id}/cancel")
    public ResponseEntity<ApiResponseDto<AppointmentResponseDto>> cancelAppointment(
            @PathVariable UUID id,
            @RequestBody(required = false) Map<String, String> payload) {
        String reason = payload != null ? payload.get("reason") : null;
        AppointmentResponseDto cancelled = receptionistService.cancelAppointment(id, reason);
        return ResponseEntity.ok(ApiResponseDto.success("Appointment cancelled successfully", cancelled));
    }

    @PostMapping("/appointments/allocate")
    public ResponseEntity<ApiResponseDto<AppointmentResponseDto>> allocatePatient(
            @Valid @RequestBody PatientAllocationRequestDto requestDto) {
        AppointmentResponseDto allocated = receptionistService.allocatePatient(requestDto);
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponseDto.success("Appointment allocated successfully with ID " + allocated.getAppointmentNumber(), allocated));
    }

    @GetMapping("/queue")
    public ResponseEntity<ApiResponseDto<List<QueueItemResponseDto>>> getPatientQueue(
            @RequestParam(required = false, defaultValue = "ACTIVE") String filter) {
        List<QueueItemResponseDto> queue = receptionistService.getPatientQueue(filter);
        return ResponseEntity.ok(ApiResponseDto.success("Patient queue fetched successfully", queue));
    }

    @GetMapping("/billing")
    public ResponseEntity<ApiResponseDto<List<BillResponseDto>>> getBills(
            @RequestParam(required = false) String search,
            @RequestParam(required = false, defaultValue = "ALL") String status) {
        List<BillResponseDto> bills = receptionistService.getBills(search, status);
        return ResponseEntity.ok(ApiResponseDto.success("Bills fetched successfully", bills));
    }

    @PostMapping("/billing/{appointmentId}/pay")
    public ResponseEntity<ApiResponseDto<BillResponseDto>> recordPayment(
            @PathVariable UUID appointmentId,
            @Valid @RequestBody RecordPaymentRequestDto paymentRequestDto) {
        BillResponseDto bill = receptionistService.recordPayment(appointmentId, paymentRequestDto);
        return ResponseEntity.ok(ApiResponseDto.success("Payment recorded successfully", bill));
    }

    @GetMapping("/notifications")
    public ResponseEntity<ApiResponseDto<List<ReceptionistNotificationDto>>> getNotifications() {
        List<ReceptionistNotificationDto> notifications = receptionistService.getNotifications();
        return ResponseEntity.ok(ApiResponseDto.success("Reception notifications fetched successfully", notifications));
    }

    // --- Staff Management Operations (Receptionist Operational Administration) ---

    @GetMapping("/staff")
    public ResponseEntity<ApiResponseDto<List<StaffResponseDto>>> getStaffList(
            @RequestParam(required = false) String search,
            @RequestParam(required = false) UserRole role,
            @RequestParam(required = false) Boolean isActive,
            @RequestParam(required = false) StaffInvitationStatus status) {
        List<StaffResponseDto> staff = staffService.getStaffList(search, role, isActive, status);
        return ResponseEntity.ok(ApiResponseDto.success("Staff directory retrieved successfully", staff));
    }

    @GetMapping("/staff/{id}")
    public ResponseEntity<ApiResponseDto<StaffResponseDto>> getStaffById(@PathVariable UUID id) {
        StaffResponseDto staff = staffService.getStaffById(id);
        return ResponseEntity.ok(ApiResponseDto.success("Staff profile retrieved successfully", staff));
    }

    @PostMapping("/staff")
    public ResponseEntity<ApiResponseDto<StaffResponseDto>> provisionStaff(
            @Valid @RequestBody CreateStaffRequestDto dto) {
        StaffResponseDto created = staffService.provisionStaff(dto);
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponseDto.success("Staff member provisioned and invitation dispatched successfully", created));
    }

    @PutMapping("/staff/{id}")
    public ResponseEntity<ApiResponseDto<StaffResponseDto>> updateStaff(
            @PathVariable UUID id,
            @Valid @RequestBody UpdateStaffRequestDto dto) {
        StaffResponseDto updated = staffService.updateStaff(id, dto);
        return ResponseEntity.ok(ApiResponseDto.success("Staff details updated successfully", updated));
    }

    @PatchMapping("/staff/{id}/status")
    public ResponseEntity<ApiResponseDto<StaffResponseDto>> updateStaffStatus(
            @PathVariable UUID id,
            @Valid @RequestBody UpdateStaffStatusDto dto) {
        StaffResponseDto updated = staffService.updateStaffStatus(id, dto.getIsActive());
        String msg = Boolean.TRUE.equals(dto.getIsActive())
                ? "Staff account activated successfully"
                : "Staff account deactivated successfully";
        return ResponseEntity.ok(ApiResponseDto.success(msg, updated));
    }

    @PostMapping("/staff/{id}/resend-invitation")
    public ResponseEntity<ApiResponseDto<StaffResponseDto>> resendInvitation(@PathVariable UUID id) {
        StaffResponseDto updated = staffService.resendInvitation(id);
        return ResponseEntity.ok(ApiResponseDto.success("Invitation re-dispatched successfully", updated));
    }

    @GetMapping("/staff/invitations")
    public ResponseEntity<ApiResponseDto<List<StaffResponseDto>>> getStaffInvitations() {
        List<StaffResponseDto> invitations = staffService.getPendingInvitations();
        return ResponseEntity.ok(ApiResponseDto.success("Pending staff invitations retrieved successfully", invitations));
    }

    @GetMapping("/staff/generate-login-id")
    public ResponseEntity<ApiResponseDto<Map<String, String>>> generateStaffLoginId(
            @RequestParam String firstName,
            @RequestParam(required = false, defaultValue = "") String lastName,
            @RequestParam String role) {
        Map<String, String> preview = staffService.previewStaffLoginId(firstName, lastName, role);
        return ResponseEntity.ok(ApiResponseDto.success("Login ID generated successfully", preview));
    }

    @GetMapping("/staff/audit-logs")
    public ResponseEntity<ApiResponseDto<List<StaffAuditLogDto>>> getStaffAuditLogs() {
        List<StaffAuditLogDto> logs = staffService.getAuditLogs();
        return ResponseEntity.ok(ApiResponseDto.success("Staff administrative audit logs retrieved successfully", logs));
    }
}





