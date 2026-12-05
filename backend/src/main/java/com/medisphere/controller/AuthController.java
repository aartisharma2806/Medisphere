package com.medisphere.controller;

import com.medisphere.dto.ApiResponseDto;
import com.medisphere.dto.UserProfileDto;
import com.medisphere.security.UserPrincipal;
import com.medisphere.service.AuthService;
import com.medisphere.service.UserService;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.Map;
import java.util.UUID;

/**
 * Controller handling user authentication verification and profile synchronization.
 */
@RestController
@RequestMapping("/api/auth")
public class AuthController {

    private final AuthService authService;
    private final UserService userService;
    private final com.medisphere.service.PatientService patientService;

    public AuthController(AuthService authService, UserService userService, com.medisphere.service.PatientService patientService) {
        this.authService = authService;
        this.userService = userService;
        this.patientService = patientService;
    }

    /**
     * Retrieves the profile of the currently authenticated user.
     * If the profile record has not yet been initialized in public.profiles,
     * it auto-initializes with default patient role.
     */
    @GetMapping("/me")
    public ResponseEntity<ApiResponseDto<UserProfileDto>> getCurrentUserProfile(Authentication authentication) {
        UUID userId = UserPrincipal.getUserId(authentication);
        String email = UserPrincipal.getEmail(authentication);
        try {
            UserProfileDto profile = userService.getUserProfile(userId);
            if (Boolean.FALSE.equals(profile.getIsActive())) {
                return ResponseEntity.status(org.springframework.http.HttpStatus.FORBIDDEN)
                        .body(ApiResponseDto.error("Your account has been deactivated. Please contact hospital administration."));
            }
            if (profile.getRole() == com.medisphere.entity.UserRole.PATIENT) {
                patientService.getOrProvisionPatient(userId, email, profile.getFirstName(), profile.getLastName());
            }
            return ResponseEntity.ok(ApiResponseDto.success("User profile retrieved successfully", profile));
        } catch (com.medisphere.exception.ResourceNotFoundException ex) {
            // Only server-managed app_metadata may initialize ADMIN; all other unprovisioned users default to PATIENT.
            String trustedAppRole = UserPrincipal.getTrustedAppMetadataRole(authentication);
            String roleToInitialize = "ADMIN".equalsIgnoreCase(trustedAppRole) ? "ADMIN" : "PATIENT";
            UserProfileDto initialized = authService.syncUserProfile(userId, email, roleToInitialize, "Patient", "");
            if (initialized.getRole() == com.medisphere.entity.UserRole.PATIENT) {
                patientService.getOrProvisionPatient(userId, email, "Patient", "");
            }
            return ResponseEntity.ok(ApiResponseDto.success("User profile initialized successfully", initialized));
        }
    }

    /**
     * Synchronizes a user record in `public.profiles` upon initial signup or login.
     * Ignores client-supplied role fields: unprovisioned self-registrations always default to PATIENT,
     * and staff roles may only be assigned via authorized server-side staff provisioning.
     */
    @PostMapping("/sync-profile")
    public ResponseEntity<ApiResponseDto<UserProfileDto>> syncProfile(
            Authentication authentication,
            @RequestBody(required = false) Map<String, String> body) {
        UUID userId = UserPrincipal.getUserId(authentication);
        String email = UserPrincipal.getEmail(authentication);

        String firstName = body != null ? body.get("firstName") : null;
        String lastName = body != null ? body.get("lastName") : null;

        // Public signups and OAuth logins may never elevate to RECEPTIONIST or other staff roles via request body.
        String trustedAppRole = UserPrincipal.getTrustedAppMetadataRole(authentication);
        String role = "ADMIN".equalsIgnoreCase(trustedAppRole) ? "ADMIN" : "PATIENT";

        UserProfileDto synced = authService.syncUserProfile(userId, email, role, firstName, lastName);
        if (synced.getRole() == com.medisphere.entity.UserRole.PATIENT) {
            patientService.getOrProvisionPatient(userId, email, firstName, lastName);
        }
        return ResponseEntity.ok(ApiResponseDto.success("Profile synchronized successfully", synced));
    }
}
