package com.medisphere.controller;

import com.medisphere.dto.*;
import com.medisphere.security.UserPrincipal;
import com.medisphere.service.PatientPortalService;
import com.medisphere.service.PatientService;
import jakarta.validation.Valid;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDate;
import java.util.List;
import java.util.UUID;

/**
 * REST Controller for Patient Health Portal.
 * Strictly restricted to authenticated users with ROLE_PATIENT authority.
 * Automatically resolves patient identity from the verified Supabase JWT principal.
 */
@RestController
@RequestMapping("/api/patient")
@PreAuthorize("hasRole('PATIENT')")
public class PatientController {

    private final PatientService patientService;
    private final PatientPortalService patientPortalService;

    public PatientController(PatientService patientService, PatientPortalService patientPortalService) {
        this.patientService = patientService;
        this.patientPortalService = patientPortalService;
    }

    /**
     * Retrieves the verified patient profile for the currently authenticated user.
     * Idempotently auto-provisions if this is a first-time Google sign-in.
     */
    @GetMapping({"/profile", "/me"})
    public ResponseEntity<ApiResponseDto<PatientResponseDto>> getCurrentPatientProfile(Authentication authentication) {
        UUID userId = UserPrincipal.getUserId(authentication);
        String email = UserPrincipal.getEmail(authentication);
        PatientResponseDto profile = patientService.getOrProvisionPatient(userId, email, null, null);
        return ResponseEntity.ok(ApiResponseDto.success("Verified patient profile retrieved successfully", profile));
    }

    /**
     * Completes missing demographic and emergency contact details for a Google-authenticated patient.
     */
    @PostMapping("/complete-profile")
    public ResponseEntity<ApiResponseDto<PatientResponseDto>> completeProfile(
            Authentication authentication,
            @Valid @RequestBody CompletePatientProfileDto dto) {
        UUID userId = UserPrincipal.getUserId(authentication);
        String email = UserPrincipal.getEmail(authentication);
        PatientResponseDto completed = patientService.completePatientProfile(userId, email, dto);
        return ResponseEntity.ok(ApiResponseDto.success("Patient profile completed successfully", completed));
    }

    /**
     * Verifies and links an existing walk-in patient record to the currently authenticated Supabase patient account.
     */
    @PostMapping("/link-walkin")
    public ResponseEntity<ApiResponseDto<PatientResponseDto>> linkWalkInPatient(
            Authentication authentication,
            @Valid @RequestBody LinkWalkInPatientDto dto) {
        UUID userId = UserPrincipal.getUserId(authentication);
        String email = UserPrincipal.getEmail(authentication);
        boolean emailVerified = UserPrincipal.isEmailVerified(authentication);
        PatientResponseDto linked = patientService.linkWalkInPatient(userId, email, emailVerified, dto);
        return ResponseEntity.ok(ApiResponseDto.success("Walk-in patient record linked successfully", linked));
    }

    /**
     * Returns real database-derived dashboard statistics and activity timeline for the authenticated patient.
     */
    @GetMapping("/dashboard")
    public ResponseEntity<ApiResponseDto<PatientDashboardDto>> getDashboardOverview(Authentication authentication) {
        PatientDashboardDto dashboard = patientPortalService.getDashboard(authentication);
        return ResponseEntity.ok(ApiResponseDto.success("Patient portal overview fetched", dashboard));
    }

    /**
     * Retrieves the hospital doctor directory for patient consultation booking and doctor discovery.
     */
    @GetMapping("/doctors")
    public ResponseEntity<ApiResponseDto<List<PatientDoctorDto>>> getDoctors(
            @RequestParam(required = false) String specialization,
            @RequestParam(required = false) String search,
            @RequestParam(required = false) Boolean available) {
        List<PatientDoctorDto> doctors = patientPortalService.getDoctorDirectory(specialization, search, available);
        return ResponseEntity.ok(ApiResponseDto.success("Doctor directory retrieved successfully", doctors));
    }

    /**
     * Retrieves approved public doctor profile details plus only the authenticated patient's
     * own visit relationship with that physician.
     */
    @GetMapping("/doctors/{doctorId}")
    public ResponseEntity<ApiResponseDto<PatientDoctorDetailsDto>> getDoctorDetails(
            Authentication authentication,
            @PathVariable UUID doctorId) {
        PatientDoctorDetailsDto details = patientPortalService.getDoctorDetails(authentication, doctorId);
        return ResponseEntity.ok(ApiResponseDto.success("Doctor profile details retrieved successfully", details));
    }

    /**
     * Retrieves real-time available 30-minute consultation slots for a doctor on a given date.
     */
    @GetMapping("/doctors/{doctorId}/slots")
    public ResponseEntity<ApiResponseDto<DoctorSlotsResponseDto>> getDoctorSlots(
            @PathVariable UUID doctorId,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate date) {
        DoctorSlotsResponseDto slots = patientPortalService.getDoctorSlots(doctorId, date);
        return ResponseEntity.ok(ApiResponseDto.success("Available doctor slots retrieved successfully", slots));
    }

    /**
     * Books an appointment for the authenticated patient with concurrency and double-booking protection.
     */
    @PostMapping("/appointments/book")
    public ResponseEntity<ApiResponseDto<AppointmentResponseDto>> bookAppointment(
            Authentication authentication,
            @Valid @RequestBody PatientBookAppointmentRequestDto dto) {
        AppointmentResponseDto appointment = patientPortalService.bookAppointment(authentication, dto);
        return ResponseEntity.ok(ApiResponseDto.success("Appointment booked successfully", appointment));
    }

    /**
     * Retrieves all appointments belonging strictly to the authenticated patient.
     */
    @GetMapping("/appointments")
    public ResponseEntity<ApiResponseDto<List<AppointmentResponseDto>>> getMyAppointments(Authentication authentication) {
        List<AppointmentResponseDto> appointments = patientPortalService.getMyAppointments(authentication);
        return ResponseEntity.ok(ApiResponseDto.success("Patient appointments retrieved successfully", appointments));
    }

    /**
     * Retrieves single appointment details belonging strictly to the authenticated patient.
     */
    @GetMapping("/appointments/{id}")
    public ResponseEntity<ApiResponseDto<AppointmentResponseDto>> getAppointmentDetails(
            Authentication authentication,
            @PathVariable UUID id) {
        AppointmentResponseDto appointment = patientPortalService.getAppointmentDetails(authentication, id);
        return ResponseEntity.ok(ApiResponseDto.success("Appointment details retrieved successfully", appointment));
    }

    /**
     * Reschedules an eligible appointment owned by the authenticated patient.
     */
    @PutMapping("/appointments/{id}/reschedule")
    public ResponseEntity<ApiResponseDto<AppointmentResponseDto>> rescheduleAppointment(
            Authentication authentication,
            @PathVariable UUID id,
            @Valid @RequestBody PatientRescheduleAppointmentDto dto) {
        AppointmentResponseDto updated = patientPortalService.rescheduleAppointment(authentication, id, dto);
        return ResponseEntity.ok(ApiResponseDto.success("Appointment rescheduled successfully", updated));
    }

    /**
     * Cancels an eligible appointment owned by the authenticated patient and releases its slot.
     */
    @PutMapping("/appointments/{id}/cancel")
    public ResponseEntity<ApiResponseDto<AppointmentResponseDto>> cancelAppointment(
            Authentication authentication,
            @PathVariable UUID id,
            @Valid @RequestBody(required = false) PatientCancelAppointmentDto dto) {
        String reason = dto != null ? dto.getReason() : null;
        AppointmentResponseDto cancelled = patientPortalService.cancelAppointment(authentication, id, reason);
        return ResponseEntity.ok(ApiResponseDto.success("Appointment cancelled successfully", cancelled));
    }

    /**
     * Retrieves permitted medical consultation history strictly for the authenticated patient.
     * Read-only endpoint.
     */
    @GetMapping("/records")
    public ResponseEntity<ApiResponseDto<List<PatientMedicalRecordDto>>> getMyMedicalRecords(
            Authentication authentication,
            @RequestParam(required = false) String search,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate fromDate,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate toDate) {
        List<PatientMedicalRecordDto> records = patientPortalService.getMyMedicalRecords(authentication, search, fromDate, toDate);
        return ResponseEntity.ok(ApiResponseDto.success("Patient medical records retrieved successfully", records));
    }

    /**
     * Retrieves single permitted medical consultation record verifying patient ownership.
     * Read-only endpoint.
     */
    @GetMapping("/records/{recordId}")
    public ResponseEntity<ApiResponseDto<PatientMedicalRecordDto>> getMedicalRecordDetails(
            Authentication authentication,
            @PathVariable UUID recordId) {
        PatientMedicalRecordDto record = patientPortalService.getMedicalRecordDetails(authentication, recordId);
        return ResponseEntity.ok(ApiResponseDto.success("Medical record retrieved successfully", record));
    }

    /**
     * Retrieves prescriptions belonging strictly to the authenticated patient.
     * Read-only endpoint.
     */
    @GetMapping("/prescriptions")
    public ResponseEntity<ApiResponseDto<List<PatientPrescriptionDto>>> getMyPrescriptions(
            Authentication authentication,
            @RequestParam(required = false) String status,
            @RequestParam(required = false) String search) {
        List<PatientPrescriptionDto> prescriptions = patientPortalService.getMyPrescriptions(authentication, status, search);
        return ResponseEntity.ok(ApiResponseDto.success("Patient prescriptions retrieved successfully", prescriptions));
    }

    /**
     * Retrieves single prescription details verifying patient ownership.
     * Read-only endpoint.
     */
    @GetMapping("/prescriptions/{prescriptionId}")
    public ResponseEntity<ApiResponseDto<PatientPrescriptionDto>> getPrescriptionDetails(
            Authentication authentication,
            @PathVariable UUID prescriptionId) {
        PatientPrescriptionDto prescription = patientPortalService.getPrescriptionDetails(authentication, prescriptionId);
        return ResponseEntity.ok(ApiResponseDto.success("Prescription details retrieved successfully", prescription));
    }
}
