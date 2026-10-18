package com.medisphere.security;

import org.springframework.core.convert.converter.Converter;
import org.springframework.security.authentication.AbstractAuthenticationToken;
import org.springframework.security.core.GrantedAuthority;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.security.oauth2.server.resource.authentication.JwtAuthenticationToken;
import org.springframework.stereotype.Component;

import java.util.ArrayList;
import java.util.Collection;
import java.util.List;
import java.util.Map;

/**
 * Extracts User Roles and Authorities from Supabase-issued JWTs.
 * 
 * Supabase stores user role information inside:
 * 1. `jwt.claims["user_metadata"]["role"]`
 * 2. Or `jwt.claims["app_metadata"]["role"]`
 * 3. Or directly in `jwt.claims["role"]`
 * 
 * This converter inspects these claims and maps them to Spring Security `ROLE_<NAME>` authorities.
 */
@Component
public class SupabaseJwtAuthenticationConverter implements Converter<Jwt, AbstractAuthenticationToken> {

    @Override
    public AbstractAuthenticationToken convert(Jwt jwt) {
        Collection<GrantedAuthority> authorities = extractAuthorities(jwt);
        return new JwtAuthenticationToken(jwt, authorities, jwt.getSubject());
    }

    private Collection<GrantedAuthority> extractAuthorities(Jwt jwt) {
        List<GrantedAuthority> authorities = new ArrayList<>();

        // Check user_metadata (default location for frontend signup metadata)
        Map<String, Object> userMetadata = jwt.getClaim("user_metadata");
        if (userMetadata != null && userMetadata.containsKey("role")) {
            String roleName = String.valueOf(userMetadata.get("role")).toUpperCase();
            authorities.add(new SimpleGrantedAuthority("ROLE_" + roleName));
        }

        // Check app_metadata (location for administrative roles)
        Map<String, Object> appMetadata = jwt.getClaim("app_metadata");
        if (appMetadata != null && appMetadata.containsKey("role")) {
            String roleName = String.valueOf(appMetadata.get("role")).toUpperCase();
            authorities.add(new SimpleGrantedAuthority("ROLE_" + roleName));
        }

        // Fallback: If no role is present, default to ROLE_PATIENT
        if (authorities.isEmpty()) {
            authorities.add(new SimpleGrantedAuthority("ROLE_PATIENT"));
        }

        return authorities;
    }
}
