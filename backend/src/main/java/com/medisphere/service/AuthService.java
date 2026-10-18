package com.medisphere.service;

import com.medisphere.dto.UserProfileDto;
import com.medisphere.entity.User;
import com.medisphere.entity.UserRole;
import com.medisphere.repository.UserRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.UUID;

/**
 * Service managing user synchronization between Supabase Auth and the application profiles table.
 */
@Service
public class AuthService {

    private final UserRepository userRepository;

    public AuthService(UserRepository userRepository) {
        this.userRepository = userRepository;
    }

    /**
     * Synchronizes a user record in `public.profiles` after authentication via Supabase.
     */
    @Transactional
    public UserProfileDto syncUserProfile(UUID userId, String email, String roleStr, String firstName, String lastName) {
        UserRole role;
        try {
            role = (roleStr != null) ? UserRole.valueOf(roleStr.toUpperCase()) : UserRole.PATIENT;
        } catch (IllegalArgumentException e) {
            role = UserRole.PATIENT;
        }

        final UserRole assignedRole = role;
        User user = userRepository.findById(userId).orElseGet(() -> {
            User newUser = new User(userId, email, assignedRole, firstName != null ? firstName : "User", lastName != null ? lastName : "");
            return newUser;
        });

        user.setEmail(email);
        if (firstName != null) user.setFirstName(firstName);
        if (lastName != null) user.setLastName(lastName);
        user = userRepository.save(user);

        return new UserProfileDto(
                user.getId(),
                user.getEmail(),
                user.getRole(),
                user.getFirstName(),
                user.getLastName(),
                user.getPhoneNumber(),
                user.getAvatarUrl()
        );
    }
}
