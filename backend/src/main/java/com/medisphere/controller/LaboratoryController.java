package com.medisphere.controller;

import com.medisphere.dto.*;
import com.medisphere.service.LaboratoryService;
import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;
import java.util.UUID;

/**
 * REST Controller for Diagnostic Laboratory operations: test intake, specimen collection,
 * laboratory processing, results entry, and finalized diagnostic reports.
 * Protected with ROLE_LAB_STAFF, ROLE_LABORATORY_STAFF, or ROLE_ADMIN.
 */
@RestController
@RequestMapping("/api/laboratory")
@PreAuthorize("hasAnyRole('LAB_STAFF', 'LABORATORY_STAFF', 'ADMIN')")
public class LaboratoryController {

    private final LaboratoryService laboratoryService;

    public LaboratoryController(LaboratoryService laboratoryService) {
        this.laboratoryService = laboratoryService;
    }

    /**
     * Aggregated KPI metrics, today's requests, pending collections, and recent completions.
     */
    @GetMapping("/dashboard")
    public ResponseEntity<ApiResponseDto<LabDashboardStatsDto>> getDashboardOverview() {
        LabDashboardStatsDto overview = laboratoryService.getDashboardOverview();
        return ResponseEntity.ok(ApiResponseDto.success("Laboratory operations dashboard overview fetched", overview));
    }

    /**
     * Searches and filters diagnostic test orders and requests.
     */
    @GetMapping("/requests")
    public ResponseEntity<ApiResponseDto<List<LabReportResponseDto>>> getTestRequests(
            @RequestParam(required = false) String status,
            @RequestParam(required = false) String category,
            @RequestParam(required = false) String search) {
        List<LabReportResponseDto> list = laboratoryService.getTestRequests(status, category, search);
        return ResponseEntity.ok(ApiResponseDto.success("Test requests retrieved successfully", list));
    }

    /**
     * Retrieves single test order details.
     */
    @GetMapping("/requests/{id}")
    public ResponseEntity<ApiResponseDto<LabReportResponseDto>> getTestRequestById(@PathVariable UUID id) {
        LabReportResponseDto details = laboratoryService.getTestRequestById(id);
        return ResponseEntity.ok(ApiResponseDto.success("Test request details retrieved", details));
    }

    /**
     * Logs a new incoming diagnostic test order.
     */
    @PostMapping("/requests")
    public ResponseEntity<ApiResponseDto<LabReportResponseDto>> createTestRequest(@Valid @RequestBody CreateTestRequestDto dto) {
        LabReportResponseDto created = laboratoryService.createTestRequest(dto);
        return ResponseEntity.ok(ApiResponseDto.success("Diagnostic test order created successfully", created));
    }

    /**
     * Records specimen sample collection, barcode assignment, and timestamps.
     */
    @PostMapping("/samples/{id}/collect")
    public ResponseEntity<ApiResponseDto<LabReportResponseDto>> collectSample(
            @PathVariable UUID id,
            @Valid @RequestBody SampleCollectionDto dto) {
        LabReportResponseDto updated = laboratoryService.collectSample(id, dto);
        return ResponseEntity.ok(ApiResponseDto.success("Specimen sample collected and logged", updated));
    }

    /**
     * Rejects an unsuitable specimen sample with reason.
     */
    @PostMapping("/samples/{id}/reject")
    public ResponseEntity<ApiResponseDto<LabReportResponseDto>> rejectSample(
            @PathVariable UUID id,
            @Valid @RequestBody SampleRejectionDto dto) {
        LabReportResponseDto updated = laboratoryService.rejectSample(id, dto);
        return ResponseEntity.ok(ApiResponseDto.success("Specimen sample rejected", updated));
    }

    /**
     * Starts bench testing / analyzer analysis on a collected specimen.
     */
    @PostMapping("/tests/{id}/start")
    public ResponseEntity<ApiResponseDto<LabReportResponseDto>> startAnalysis(@PathVariable UUID id) {
        LabReportResponseDto updated = laboratoryService.startTestAnalysis(id);
        return ResponseEntity.ok(ApiResponseDto.success("Test analysis started", updated));
    }

    /**
     * Records test observations, measured values, reference intervals, and draft/final flags.
     */
    @PatchMapping("/tests/{id}/results")
    public ResponseEntity<ApiResponseDto<LabReportResponseDto>> recordResults(
            @PathVariable UUID id,
            @Valid @RequestBody EnterTestResultsDto dto,
            Authentication authentication) {
        LabReportResponseDto updated = laboratoryService.recordTestResults(id, dto, authentication);
        return ResponseEntity.ok(ApiResponseDto.success("Test findings and results recorded", updated));
    }

    /**
     * Finalizes and locks a completed diagnostic report.
     */
    @PostMapping("/reports/{id}/finalize")
    public ResponseEntity<ApiResponseDto<LabReportResponseDto>> finalizeReport(
            @PathVariable UUID id,
            @RequestParam(required = false) String finalizedBy,
            Authentication authentication) {
        LabReportResponseDto updated = laboratoryService.finalizeReport(id, finalizedBy, authentication);
        return ResponseEntity.ok(ApiResponseDto.success("Laboratory report finalized and verified", updated));
    }

    /**
     * Retrieves completed and verified laboratory reports.
     */
    @GetMapping("/reports")
    public ResponseEntity<ApiResponseDto<List<LabReportResponseDto>>> getCompletedReports(
            @RequestParam(required = false) String search) {
        List<LabReportResponseDto> reports = laboratoryService.getCompletedReports(search);
        return ResponseEntity.ok(ApiResponseDto.success("Finalized laboratory reports fetched", reports));
    }

    /**
     * Retrieves patient directory scoped strictly to lab patient histories.
     */
    @GetMapping("/patients")
    public ResponseEntity<ApiResponseDto<List<LabPatientSummaryDto>>> getPatients(
            @RequestParam(required = false) String search) {
        List<LabPatientSummaryDto> patients = laboratoryService.getLabPatients(search);
        return ResponseEntity.ok(ApiResponseDto.success("Laboratory patient directory fetched", patients));
    }

    /**
     * Lists registered patients available for logging new diagnostic test orders.
     */
    @GetMapping("/patients/lookup")
    public ResponseEntity<ApiResponseDto<List<LabPatientSummaryDto>>> getOrderablePatients(
            @RequestParam(required = false) String search) {
        List<LabPatientSummaryDto> patients = laboratoryService.getOrderablePatients(search);
        return ResponseEntity.ok(ApiResponseDto.success("Selectable laboratory patients fetched", patients));
    }

    /**
     * Lists registered doctors available as ordering physicians when logging new test orders.
     */
    @GetMapping("/doctors")
    public ResponseEntity<ApiResponseDto<List<Map<String, Object>>>> getOrderableDoctors() {
        List<Map<String, Object>> doctors = laboratoryService.getOrderableDoctors();
        return ResponseEntity.ok(ApiResponseDto.success("Ordering physicians fetched", doctors));
    }

    /**
     * Full lab diagnostic history for a specific patient.
     */
    @GetMapping("/patients/{id}/history")
    public ResponseEntity<ApiResponseDto<List<LabReportResponseDto>>> getPatientHistory(@PathVariable UUID id) {
        List<LabReportResponseDto> history = laboratoryService.getPatientLabHistory(id);
        return ResponseEntity.ok(ApiResponseDto.success("Patient diagnostic history fetched", history));
    }

    /**
     * Laboratory operational notifications.
     */
    @GetMapping("/notifications")
    public ResponseEntity<ApiResponseDto<List<LabNotificationDto>>> getNotifications() {
        List<LabNotificationDto> notifications = laboratoryService.getNotifications();
        return ResponseEntity.ok(ApiResponseDto.success("Laboratory notifications fetched", notifications));
    }

    /**
     * Laboratory staff profile and credentials.
     */
    @GetMapping("/profile")
    public ResponseEntity<ApiResponseDto<LabStaffProfileDto>> getProfile(Authentication authentication) {
        LabStaffProfileDto profile = laboratoryService.getStaffProfile(authentication);
        return ResponseEntity.ok(ApiResponseDto.success("Laboratory staff profile fetched", profile));
    }

    /**
     * Updates laboratory staff profile settings.
     */
    @PutMapping("/profile")
    public ResponseEntity<ApiResponseDto<LabStaffProfileDto>> updateProfile(
            Authentication authentication,
            @Valid @RequestBody LabStaffProfileDto dto) {
        LabStaffProfileDto updated = laboratoryService.updateStaffProfile(authentication, dto);
        return ResponseEntity.ok(ApiResponseDto.success("Laboratory staff profile updated", updated));
    }
}
