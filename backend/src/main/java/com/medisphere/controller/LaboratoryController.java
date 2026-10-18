package com.medisphere.controller;

import com.medisphere.dto.ApiResponseDto;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.HashMap;
import java.util.Map;

/**
 * REST Controller for Diagnostic Laboratory operations.
 * Requires ROLE_LAB_STAFF authority.
 */
@RestController
@RequestMapping("/api/laboratory")
@PreAuthorize("hasAnyRole('LAB_STAFF', 'ADMIN')")
public class LaboratoryController {

    @GetMapping("/dashboard")
    public ResponseEntity<ApiResponseDto<Map<String, Object>>> getDashboardOverview() {
        Map<String, Object> stats = new HashMap<>();
        stats.put("pendingSpecimens", 12);
        stats.put("underAnalysis", 9);
        stats.put("completedToday", 28);
        stats.put("criticalFlags", 2);
        stats.put("phase", "Phase 1 - Scaffolding Active");

        return ResponseEntity.ok(ApiResponseDto.success("Laboratory diagnostic dashboard fetched", stats));
    }
}
