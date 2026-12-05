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

    /**
     * Extracts the user role strictly from server-managed `app_metadata` claims.
     */
    public static String getTrustedAppMetadataRole(Authentication authentication) {
        if (authentication instanceof JwtAuthenticationToken jwtAuth) {
            Jwt jwt = jwtAuth.getToken();
            java.util.Map<String, Object> appMeta = jwt.getClaim("app_metadata");
            if (appMeta != null && appMeta.containsKey("role") && appMeta.get("role") != null) {
                return String.valueOf(appMeta.get("role")).trim();
            }
        }
        return null;
    }

    /**
     * Extracts the user role strictly from server-managed `app_metadata` claims.
     * Never trusts client-editable `user_metadata` claims.
     */
    public static String getRole(Authentication authentication) {
        return getTrustedAppMetadataRole(authentication);
    }

    /**
     * Verifies whether the authenticated Supabase token carries a verified email claim.
     */
    public static boolean isEmailVerified(Authentication authentication) {
        if (!(authentication instanceof JwtAuthenticationToken jwtAuth)) {
            return false;
        }
        Jwt jwt = jwtAuth.getToken();
        if (Boolean.TRUE.equals(asBoolean(jwt.getClaim("is_anonymous")))) {
            return false;
        }
        Boolean topLevel = asBoolean(jwt.getClaim("email_verified"));
        if (topLevel != null) {
            return topLevel;
        }
        Object userMetaObj = jwt.getClaim("user_metadata");
        if (userMetaObj instanceof java.util.Map<?, ?> userMeta) {
            Boolean metaVerified = asBoolean(userMeta.get("email_verified"));
            return Boolean.TRUE.equals(metaVerified);
        }
        return false;
    }

    private static Boolean asBoolean(Object value) {
        if (value instanceof Boolean boolValue) {
            return boolValue;
        }
        if (value instanceof String strValue) {
            if ("true".equalsIgnoreCase(strValue.trim())) {
                return Boolean.TRUE;
            }
            if ("false".equalsIgnoreCase(strValue.trim())) {
                return Boolean.FALSE;
            }
        }
        return null;
    }
}

