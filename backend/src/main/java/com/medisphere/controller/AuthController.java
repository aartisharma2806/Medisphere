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

    public AuthController(AuthService authService, UserService userService) {
        this.authService = authService;
        this.userService = userService;
    }

    /**
     * Retrieves the profile of the currently authenticated user.
     */
    @GetMapping("/me")
    public ResponseEntity<ApiResponseDto<UserProfileDto>> getCurrentUserProfile(Authentication authentication) {
        UUID userId = UserPrincipal.getUserId(authentication);
        UserProfileDto profile = userService.getUserProfile(userId);
        return ResponseEntity.ok(ApiResponseDto.success("User profile retrieved successfully", profile));
    }

    /**
     * Synchronizes a user record in `public.profiles` upon initial signup or login.
     */
    @PostMapping("/sync-profile")
    public ResponseEntity<ApiResponseDto<UserProfileDto>> syncProfile(
            Authentication authentication,
            @RequestBody(required = false) Map<String, String> body) {
        UUID userId = UserPrincipal.getUserId(authentication);
        String email = UserPrincipal.getEmail(authentication);
        
        String role = body != null ? body.get("role") : null;
        String firstName = body != null ? body.get("firstName") : null;
        String lastName = body != null ? body.get("lastName") : null;

        UserProfileDto synced = authService.syncUserProfile(userId, email, role, firstName, lastName);
        return ResponseEntity.ok(ApiResponseDto.success("Profile synchronized successfully", synced));
    }
}
