package com.medisphere.security;

import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.security.config.Customizer;
import org.springframework.security.config.annotation.method.configuration.EnableMethodSecurity;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.annotation.web.configuration.EnableWebSecurity;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.web.cors.CorsConfigurationSource;

/**
 * Spring Security Configuration.
 * Enforces stateless JWT validation for Supabase tokens and sets up Role-Based Access Control (RBAC).
 */
@Configuration
@EnableWebSecurity
@EnableMethodSecurity(prePostEnabled = true)
public class SecurityConfig {

    private final SupabaseJwtAuthenticationConverter supabaseJwtAuthenticationConverter;
    private final CorsConfigurationSource corsConfigurationSource;

    public SecurityConfig(
            SupabaseJwtAuthenticationConverter supabaseJwtAuthenticationConverter,
            CorsConfigurationSource corsConfigurationSource) {
        this.supabaseJwtAuthenticationConverter = supabaseJwtAuthenticationConverter;
        this.corsConfigurationSource = corsConfigurationSource;
    }

    @Bean
    public SecurityFilterChain filterChain(HttpSecurity http) throws Exception {
        http
            // Enable CORS using configuration bean
            .cors(cors -> cors.configurationSource(corsConfigurationSource))

            // Disable CSRF for stateless REST APIs using Bearer tokens
            .csrf(csrf -> csrf.disable())

            // Enforce stateless session management (no server-side HTTP sessions)
            .sessionManagement(session -> session.sessionCreationPolicy(SessionCreationPolicy.STATELESS))

            // Endpoint Authorization Rules
            .authorizeHttpRequests(auth -> auth
                // Public endpoints
                .requestMatchers("/", "/api/public/**", "/api/auth/**", "/actuator/health").permitAll()

                // Admin-only endpoints
                .requestMatchers("/api/admin/**").hasRole("ADMIN")

                // Doctor endpoints
                .requestMatchers("/api/doctor/**").hasAnyRole("DOCTOR", "ADMIN")

                // Laboratory endpoints
                .requestMatchers("/api/laboratory/**").hasAnyRole("LAB_STAFF", "ADMIN")

                // Patient endpoints
                .requestMatchers("/api/patient/**").hasAnyRole("PATIENT", "ADMIN", "DOCTOR")

                // All other API requests require authentication
                .anyRequest().authenticated()
            )

            // Supabase JWT OAuth2 Resource Server validation
            .oauth2ResourceServer(oauth2 -> oauth2
                .jwt(jwt -> jwt.jwtAuthenticationConverter(supabaseJwtAuthenticationConverter))
            );

        return http.build();
    }
}
