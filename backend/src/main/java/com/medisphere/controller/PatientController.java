package com.medisphere.controller;

import com.medisphere.dto.ApiResponseDto;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.HashMap;
import java.util.Map;

/**
 * REST Controller for Patient Health Portal.
 * Requires ROLE_PATIENT, ROLE_ADMIN, or ROLE_DOCTOR authority.
 */
@RestController
@RequestMapping("/api/patient")
@PreAuthorize("hasAnyRole('PATIENT', 'ADMIN', 'DOCTOR')")
public class PatientController {

    @GetMapping("/dashboard")
    public ResponseEntity<ApiResponseDto<Map<String, Object>>> getDashboardOverview() {
        Map<String, Object> stats = new HashMap<>();
        stats.put("upcomingAppointments", 1);
        stats.put("activePrescriptions", 2);
        stats.put("completedLabReports", 3);
        stats.put("phase", "Phase 1 - Scaffolding Active");

        return ResponseEntity.ok(ApiResponseDto.success("Patient portal overview fetched", stats));
    }
}
