package com.medisphere.security;

import org.springframework.security.core.Authentication;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.security.oauth2.server.resource.authentication.JwtAuthenticationToken;

import java.util.UUID;

/**
 * Convenience helper to extract authenticated user attributes from the Spring Security context.
 */
public final class UserPrincipal {

    private UserPrincipal() {
        // Utility class
    }

    /**
     * Extracts the Supabase User ID (UUID) from the active authentication token.
     */
    public static UUID getUserId(Authentication authentication) {
        if (authentication instanceof JwtAuthenticationToken jwtAuth) {
            Jwt jwt = jwtAuth.getToken();
            return UUID.fromString(jwt.getSubject());
        }
        throw new IllegalStateException("Authentication is not a valid JwtAuthenticationToken");
    }

    /**
     * Extracts the user email claim from the active authentication token.
     */
    public static String getEmail(Authentication authentication) {
        if (authentication instanceof JwtAuthenticationToken jwtAuth) {
            Jwt jwt = jwtAuth.getToken();
            return jwt.getClaimAsString("email");
        }
        return null;
    }
}
