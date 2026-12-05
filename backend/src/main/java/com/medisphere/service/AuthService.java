package com.medisphere.service;

import com.medisphere.dto.UserProfileDto;
import com.medisphere.entity.Staff;
import com.medisphere.entity.StaffInvitationStatus;
import com.medisphere.entity.User;
import com.medisphere.entity.UserRole;
import com.medisphere.repository.StaffRepository;
import com.medisphere.repository.UserRepository;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.OffsetDateTime;
import java.util.Optional;
import java.util.UUID;

/**
 * Service managing user synchronization between Supabase Auth and the application profiles table.
 */
@Service
public class AuthService {

    private final UserRepository userRepository;
    private final StaffRepository staffRepository;

    public AuthService(UserRepository userRepository, StaffRepository staffRepository) {
        this.userRepository = userRepository;
        this.staffRepository = staffRepository;
    }

    /**
     * Synchronizes a user record in `public.profiles` after authentication via Supabase.
     * Prevents privilege escalation: unprovisioned self-registrations default to UserRole.PATIENT
     * (with UserRole.ADMIN permitted only when verified from trusted server-side metadata),
     * never assign staff roles by email or client input, preserves existing database roles,
     * and rejects deactivated accounts.
     */
    @Transactional
    public UserProfileDto syncUserProfile(UUID userId, String email, String trustedRoleStr, String firstName, String lastName) {
        String cleanEmail = (email != null && !email.isBlank()) ? email.trim().toLowerCase() : null;

        Optional<User> existingOpt = userRepository.findById(userId);
        if (existingOpt.isPresent() && Boolean.FALSE.equals(existingOpt.get().getIsActive())) {
            throw new AccessDeniedException("Your account has been deactivated. Please contact hospital administration.");
        }

        User user = existingOpt.orElseGet(() -> {
            if (cleanEmail != null && userRepository.existsByEmail(cleanEmail)) {
                throw new IllegalStateException("An account with email '" + cleanEmail + "' is already registered under a different user ID.");
            }
            UserRole assignedRole = "ADMIN".equalsIgnoreCase(trustedRoleStr != null ? trustedRoleStr.trim() : null)
                    ? UserRole.ADMIN
                    : UserRole.PATIENT;
            return new User(
                userId,
                cleanEmail != null ? cleanEmail : email,
                assignedRole,
                (firstName != null && !firstName.isBlank()) ? firstName.trim() : "Patient",
                (lastName != null && !lastName.isBlank()) ? lastName.trim() : ""
            );
        });

        if (cleanEmail != null) {
            user.setEmail(cleanEmail);
        }
        if (firstName != null && !firstName.isBlank()) {
            user.setFirstName(firstName.trim());
        }
        if (lastName != null && !lastName.isBlank()) {
            user.setLastName(lastName.trim());
        }

        // Preserve existing database role unconditionally (including ADMIN and provisioned staff roles).
        if (user.getRole() == null) {
            user.setRole(UserRole.PATIENT);
        }

        user.setUpdatedAt(OffsetDateTime.now());
        user = userRepository.save(user);

        return new UserProfileDto(
                user.getId(),
                user.getEmail(),
                user.getRole(),
                user.getFirstName(),
                user.getLastName(),
                user.getPhoneNumber(),
                user.getAvatarUrl(),
                user.getIsActive()
        );
    }
}
