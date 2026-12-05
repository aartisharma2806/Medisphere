package com.medisphere.security;

import com.medisphere.config.LocalH2DemoDataInitializer;
import com.medisphere.entity.User;
import com.medisphere.entity.UserRole;
import com.medisphere.repository.UserRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.core.convert.converter.Converter;
import org.springframework.lang.Nullable;
import org.springframework.security.authentication.AbstractAuthenticationToken;
import org.springframework.security.core.GrantedAuthority;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.security.oauth2.server.resource.authentication.JwtAuthenticationToken;
import org.springframework.stereotype.Component;

import java.util.*;

/**
 * Extracts User Roles and Authorities from Supabase-issued JWTs.
 * 
 * In accordance with MediSphere security specifications:
 * 1. The database profile (`public.profiles`) is the primary source of truth for hospital roles.
 * 2. Unauthenticated client metadata (`user_metadata`) is NOT trusted for privileged role elevation.
 * 3. Administrative roles can be derived from Supabase `app_metadata` (server-managed only).
 * 4. Default unassigned fallback is strictly `ROLE_PATIENT`.
 */
@Component
public class SupabaseJwtAuthenticationConverter implements Converter<Jwt, AbstractAuthenticationToken> {

    private static final Logger log = LoggerFactory.getLogger(SupabaseJwtAuthenticationConverter.class);

    private final UserRepository userRepository;
    private final LocalH2DemoDataInitializer localH2DemoDataInitializer;

    public SupabaseJwtAuthenticationConverter(UserRepository userRepository) {
        this(userRepository, null);
    }

    @Autowired
    public SupabaseJwtAuthenticationConverter(
            UserRepository userRepository,
            @Nullable LocalH2DemoDataInitializer localH2DemoDataInitializer) {
        this.userRepository = userRepository;
        this.localH2DemoDataInitializer = localH2DemoDataInitializer;
    }

    @Override
    public AbstractAuthenticationToken convert(Jwt jwt) {
        Collection<GrantedAuthority> authorities = extractAuthorities(jwt);
        return new JwtAuthenticationToken(jwt, authorities, jwt.getSubject());
    }

    private Collection<GrantedAuthority> extractAuthorities(Jwt jwt) {
        Set<GrantedAuthority> authorities = new HashSet<>();

        // 1. Primary Source: Check database application profile (authenticated user ID)
        try {
            UUID userId = UUID.fromString(jwt.getSubject());
            if (localH2DemoDataInitializer != null) {
                localH2DemoDataInitializer.rebindDemoUserIfH2(userId, jwt.getClaimAsString("email"));
            }
            Optional<User> userOpt = userRepository.findById(userId);
            if (userOpt.isPresent()) {
                User user = userOpt.get();
                if (Boolean.FALSE.equals(user.getIsActive())) {
                    log.warn("Hospital account {} is deactivated. Denying all authorities.", userId);
                    return Collections.emptyList();
                }
                UserRole role = user.getRole();
                if (role != null) {
                    authorities.add(new SimpleGrantedAuthority("ROLE_" + role.name()));
                    if (role == UserRole.ADMIN) {
                        authorities.add(new SimpleGrantedAuthority("ROLE_RECEPTIONIST"));
                    }
                    if (role == UserRole.LABORATORY_STAFF) {
                        authorities.add(new SimpleGrantedAuthority("ROLE_LAB_STAFF"));
                    } else if (role == UserRole.LAB_STAFF) {
                        authorities.add(new SimpleGrantedAuthority("ROLE_LABORATORY_STAFF"));
                    }
                    return new ArrayList<>(authorities);
                }
            }
        } catch (Exception ex) {
            log.debug("Could not resolve role from database repository for subject {}: {}", jwt.getSubject(), ex.getMessage());
        }

        // 2. Secondary Source: Supabase app_metadata (managed exclusively by server/admin, not client)
        Map<String, Object> appMetadata = jwt.getClaim("app_metadata");
        if (appMetadata != null && appMetadata.containsKey("role")) {
            String roleName = String.valueOf(appMetadata.get("role")).trim().toUpperCase();
            authorities.add(new SimpleGrantedAuthority("ROLE_" + roleName));
            if ("ADMIN".equals(roleName)) {
                authorities.add(new SimpleGrantedAuthority("ROLE_RECEPTIONIST"));
            }
            if ("LABORATORY_STAFF".equals(roleName)) {
                authorities.add(new SimpleGrantedAuthority("ROLE_LAB_STAFF"));
            } else if ("LAB_STAFF".equals(roleName)) {
                authorities.add(new SimpleGrantedAuthority("ROLE_LABORATORY_STAFF"));
            }
        }

        // 3. Fallback: Unauthenticated client-editable `user_metadata` must NEVER elevate to privileged roles.
        // Default any unrecognized/unprovisioned user without DB profile or server-managed app_metadata to ROLE_PATIENT.
        if (authorities.isEmpty()) {
            authorities.add(new SimpleGrantedAuthority("ROLE_PATIENT"));
        }

        return new ArrayList<>(authorities);
    }
}
