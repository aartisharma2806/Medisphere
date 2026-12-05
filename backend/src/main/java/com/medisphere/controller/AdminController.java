package com.medisphere.controller;

import com.medisphere.dto.*;
import com.medisphere.entity.StaffInvitationStatus;
import com.medisphere.entity.UserRole;
import com.medisphere.service.StaffService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.UUID;

/**
 * REST Controller for Hospital Administration and Staff operations.
 * Requires ROLE_ADMIN authority.
 */
@RestController
@RequestMapping("/api/admin")
@PreAuthorize("hasRole('ADMIN')")
public class AdminController {

    private final StaffService staffService;

    public AdminController(StaffService staffService) {
        this.staffService = staffService;
    }

    /**
     * Retrieves aggregated hospital administration statistics and recent activity directly from PostgreSQL.
     */
    @GetMapping("/dashboard")
    public ResponseEntity<ApiResponseDto<AdminDashboardStatsDto>> getDashboardOverview() {
        AdminDashboardStatsDto stats = staffService.getDashboardStatistics();
        return ResponseEntity.ok(ApiResponseDto.success("Admin dashboard statistics retrieved successfully", stats));
    }

    /**
     * Lists staff members with optional search and filters.
     */
    @GetMapping("/staff")
    public ResponseEntity<ApiResponseDto<List<StaffResponseDto>>> getStaffList(
            @RequestParam(required = false) String search,
            @RequestParam(required = false) UserRole role,
            @RequestParam(required = false) Boolean isActive,
            @RequestParam(required = false) StaffInvitationStatus status) {
        List<StaffResponseDto> staff = staffService.getStaffList(search, role, isActive, status);
        return ResponseEntity.ok(ApiResponseDto.success("Staff members retrieved successfully", staff));
    }

    /**
     * Retrieves specific staff member details by ID.
     */
    @GetMapping("/staff/{id}")
    public ResponseEntity<ApiResponseDto<StaffResponseDto>> getStaffById(@PathVariable UUID id) {
        StaffResponseDto staff = staffService.getStaffById(id);
        return ResponseEntity.ok(ApiResponseDto.success("Staff details retrieved successfully", staff));
    }

    /**
     * Provisions a new staff member and dispatches an invitation.
     */
    @PostMapping("/staff")
    public ResponseEntity<ApiResponseDto<StaffResponseDto>> provisionStaff(
            @Valid @RequestBody CreateStaffRequestDto dto) {
        StaffResponseDto created = staffService.provisionStaff(dto);
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponseDto.success("Staff member provisioned successfully", created));
    }

    /**
     * Resends an onboarding invitation email to a pending staff member.
     */
    @PostMapping("/staff/{id}/resend-invitation")
    public ResponseEntity<ApiResponseDto<StaffResponseDto>> resendInvitation(@PathVariable UUID id) {
        StaffResponseDto updated = staffService.resendInvitation(id);
        return ResponseEntity.ok(ApiResponseDto.success("Invitation re-dispatched successfully", updated));
    }

    /**
     * Updates an existing staff member's details.
     */
    @PutMapping("/staff/{id}")
    public ResponseEntity<ApiResponseDto<StaffResponseDto>> updateStaff(
            @PathVariable UUID id,
            @Valid @RequestBody UpdateStaffRequestDto dto) {
        StaffResponseDto updated = staffService.updateStaff(id, dto);
        return ResponseEntity.ok(ApiResponseDto.success("Staff member details updated successfully", updated));
    }

    /**
     * Retrieves all staff members with pending or dispatched invitations.
     */
    @GetMapping("/staff/invitations")
    public ResponseEntity<ApiResponseDto<List<StaffResponseDto>>> getStaffInvitations() {
        List<StaffResponseDto> invitations = staffService.getPendingInvitations();
        return ResponseEntity.ok(ApiResponseDto.success("Pending staff invitations retrieved successfully", invitations));
    }

    /**
     * Activates or deactivates a staff member's account.
     */
    @PatchMapping("/staff/{id}/status")
    public ResponseEntity<ApiResponseDto<StaffResponseDto>> updateStaffStatus(
            @PathVariable UUID id,
            @Valid @RequestBody UpdateStaffStatusDto dto) {
        StaffResponseDto updated = staffService.updateStaffStatus(id, dto.getIsActive());
        String msg = Boolean.TRUE.equals(dto.getIsActive())
                ? "Staff account reactivated successfully"
                : "Staff account deactivated successfully";
        return ResponseEntity.ok(ApiResponseDto.success(msg, updated));
    }
}

