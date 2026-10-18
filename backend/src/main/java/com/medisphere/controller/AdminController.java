package com.medisphere.controller;

import com.medisphere.dto.ApiResponseDto;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.HashMap;
import java.util.Map;

/**
 * REST Controller for Hospital Administration and Reception operations.
 * Requires ROLE_ADMIN authority.
 */
@RestController
@RequestMapping("/api/admin")
@PreAuthorize("hasRole('ADMIN')")
public class AdminController {

    @GetMapping("/dashboard")
    public ResponseEntity<ApiResponseDto<Map<String, Object>>> getDashboardOverview() {
        Map<String, Object> stats = new HashMap<>();
        stats.put("totalPatients", 1248);
        stats.put("activeDoctors", 32);
        stats.put("scheduledToday", 86);
        stats.put("openLabOrders", 24);
        stats.put("phase", "Phase 1 - Scaffolding Active");

        return ResponseEntity.ok(ApiResponseDto.success("Admin dashboard overview fetched", stats));
    }
}
