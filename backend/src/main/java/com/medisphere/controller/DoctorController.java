package com.medisphere.controller;

import com.medisphere.dto.ApiResponseDto;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.HashMap;
import java.util.Map;

/**
 * REST Controller for Doctor consultations, prescriptions, and patient records.
 * Requires ROLE_DOCTOR authority.
 */
@RestController
@RequestMapping("/api/doctor")
@PreAuthorize("hasAnyRole('DOCTOR', 'ADMIN')")
public class DoctorController {

    @GetMapping("/dashboard")
    public ResponseEntity<ApiResponseDto<Map<String, Object>>> getDashboardOverview() {
        Map<String, Object> stats = new HashMap<>();
        stats.put("appointmentsToday", 8);
        stats.put("assignedPatients", 64);
        stats.put("pendingPrescriptions", 3);
        stats.put("labReportsReady", 5);
        stats.put("phase", "Phase 1 - Scaffolding Active");

        return ResponseEntity.ok(ApiResponseDto.success("Doctor clinical workspace overview fetched", stats));
    }
}
