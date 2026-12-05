package com.medisphere.controller;

import com.medisphere.dto.ApiResponseDto;
import com.medisphere.dto.ResolveStaffIdentityRequestDto;
import com.medisphere.dto.StaffIdentityResponseDto;
import com.medisphere.service.StaffService;
import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

/**
 * Public Authentication Helper Controller.
 * Resolves staff usernames (Staff Login ID or Staff ID) to registered email identities
 * before Supabase password authentication.
 */
@RestController
@RequestMapping("/api/public/auth")
public class PublicAuthController {

    private final StaffService staffService;

    public PublicAuthController(StaffService staffService) {
        this.staffService = staffService;
    }

    @PostMapping("/resolve-staff-identity")
    public ResponseEntity<ApiResponseDto<StaffIdentityResponseDto>> resolveStaffIdentity(
            @Valid @RequestBody ResolveStaffIdentityRequestDto request) {
        StaffIdentityResponseDto identity = staffService.resolveStaffIdentity(request.getIdentifier());
        return ResponseEntity.ok(ApiResponseDto.success("Staff identity resolved successfully", identity));
    }
}
