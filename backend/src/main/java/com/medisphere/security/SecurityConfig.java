package com.medisphere.security;

import jakarta.servlet.http.HttpServletResponse;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.core.env.Environment;
import org.springframework.core.env.Profiles;
import org.springframework.security.config.annotation.method.configuration.EnableMethodSecurity;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.annotation.web.configuration.EnableWebSecurity;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.oauth2.core.DelegatingOAuth2TokenValidator;
import org.springframework.security.oauth2.core.OAuth2Error;
import org.springframework.security.oauth2.core.OAuth2TokenValidator;
import org.springframework.security.oauth2.core.OAuth2TokenValidatorResult;
import org.springframework.security.oauth2.jose.jws.MacAlgorithm;
import org.springframework.security.oauth2.jose.jws.SignatureAlgorithm;
import org.springframework.security.oauth2.jwt.*;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.web.cors.CorsConfigurationSource;

import javax.crypto.SecretKey;
import javax.crypto.spec.SecretKeySpec;
import java.nio.charset.StandardCharsets;
import java.time.Instant;
import java.util.ArrayList;
import java.util.Collection;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;

/**
 * Spring Security Configuration.
 * Enforces stateless JWT validation for Supabase tokens and sets up Role-Based Access Control (RBAC).
 */
@Configuration
@EnableWebSecurity
@EnableMethodSecurity(prePostEnabled = true)
public class SecurityConfig {

    private static final Logger log = LoggerFactory.getLogger(SecurityConfig.class);

    private final SupabaseJwtAuthenticationConverter supabaseJwtAuthenticationConverter;
    private final CorsConfigurationSource corsConfigurationSource;
    private final Environment environment;

    @Value("${supabase.project.url:https://placeholder-project.supabase.co}")
    private String supabaseProjectUrl;

    @Value("${supabase.jwt.secret:}")
    private String supabaseJwtSecret;

    @Value("${spring.security.oauth2.resourceserver.jwt.jwk-set-uri:}")
    private String jwkSetUri;

    public SecurityConfig(
            SupabaseJwtAuthenticationConverter supabaseJwtAuthenticationConverter,
            CorsConfigurationSource corsConfigurationSource,
            Environment environment) {
        this.supabaseJwtAuthenticationConverter = supabaseJwtAuthenticationConverter;
        this.corsConfigurationSource = corsConfigurationSource;
        this.environment = environment;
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

            // Custom Exception Handling for clean 401 Unauthorized and 403 Forbidden JSON
            .exceptionHandling(exceptions -> exceptions
                .authenticationEntryPoint(authenticationEntryPoint())
                .accessDeniedHandler(accessDeniedHandler())
            )

            // Endpoint Authorization Rules
            .authorizeHttpRequests(auth -> auth
                // Public endpoints and static frontend assets
                .requestMatchers(
                    "/",
                    "/index.html",
                    "/assets/**",
                    "/*.svg",
                    "/*.ico",
                    "/*.png",
                    "/*.json",
                    "/manifest.webmanifest",
                    "/api/health",
                    "/api/public/**",
                    "/actuator/health",
                    "/auth/**",
                    "/patient/**",
                    "/doctor/**",
                    "/receptionist/**",
                    "/laboratory/**",
                    "/staff/**"
                ).permitAll()

                // Authenticated user profile endpoints (token required)
                .requestMatchers("/api/auth/**").authenticated()

                // Admin-only endpoints
                .requestMatchers("/api/admin/**").hasRole("ADMIN")

                // Doctor endpoints
                .requestMatchers("/api/doctor/**").hasAnyRole("DOCTOR", "ADMIN")

                // Receptionist endpoints
                .requestMatchers("/api/receptionist/**").hasAnyRole("RECEPTIONIST", "ADMIN")

                // Laboratory endpoints
                .requestMatchers("/api/laboratory/**").hasAnyRole("LAB_STAFF", "LABORATORY_STAFF", "ADMIN")

                // Patient self-service portal endpoints (strictly authenticated PATIENT users)
                .requestMatchers("/api/patient/**").hasRole("PATIENT")

                // All other API requests require authentication
                .requestMatchers("/api/**").authenticated()

                // Fallback for static assets and client-side routing
                .anyRequest().permitAll()
            )

            // Supabase JWT OAuth2 Resource Server validation
            .oauth2ResourceServer(oauth2 -> oauth2
                .authenticationEntryPoint(authenticationEntryPoint())
                .accessDeniedHandler(accessDeniedHandler())
                .jwt(jwt -> jwt
                    .decoder(jwtDecoder())
                    .jwtAuthenticationConverter(supabaseJwtAuthenticationConverter)
                )
            );

        return http.build();
    }

    @Bean
    public org.springframework.security.web.AuthenticationEntryPoint authenticationEntryPoint() {
        return (request, response, authException) -> {
            log.warn("401 Unauthorized for {} {}: {}", request.getMethod(), request.getRequestURI(),
                    authException != null ? authException.getMessage() : "Missing Authorization header");
            response.setContentType("application/json;charset=UTF-8");
            response.setStatus(HttpServletResponse.SC_UNAUTHORIZED);
            response.getWriter().write("""
                {"success":false,"status":401,"error":"UNAUTHORIZED","message":"Authentication required. Please provide a valid Supabase access token in the Authorization Bearer header."}
                """);
        };
    }

    @Bean
    public org.springframework.security.web.access.AccessDeniedHandler accessDeniedHandler() {
        return (request, response, accessDeniedException) -> {
            log.warn("403 Forbidden for {} {}: {}", request.getMethod(), request.getRequestURI(),
                    accessDeniedException != null ? accessDeniedException.getMessage() : "Access denied");
            response.setContentType("application/json;charset=UTF-8");
            response.setStatus(HttpServletResponse.SC_FORBIDDEN);
            response.getWriter().write("""
                {"success":false,"status":403,"error":"FORBIDDEN","message":"Access denied. You do not possess the required permissions for this hospital resource."}
                """);
        };
    }

    /**
     * Configures Supabase JWT Decoder with strict cryptographic signature checking and claim validation.
     * Supports HMAC-SHA256 (via Supabase JWT Secret) or JWKS verification.
     * Fails closed whenever signature verification fails or production verification config is absent;
     * unverified claim parsing is strictly restricted to the explicit "dev" Spring profile when no verifier is configured.
     */
    @Bean
    public JwtDecoder jwtDecoder() {
        NimbusJwtDecoder primaryDecoder = null;

        if (supabaseJwtSecret != null && !supabaseJwtSecret.isBlank() && !supabaseJwtSecret.startsWith("your-")) {
            byte[] secretBytes = supabaseJwtSecret.getBytes(StandardCharsets.UTF_8);
            SecretKey key = new SecretKeySpec(secretBytes, "HmacSHA256");
            primaryDecoder = NimbusJwtDecoder.withSecretKey(key)
                    .macAlgorithm(MacAlgorithm.HS256)
                    .build();
        } else if (jwkSetUri != null && !jwkSetUri.isBlank()
                && !jwkSetUri.contains("placeholder-project")
                && !jwkSetUri.contains("placeholder.supabase.co")) {
            try {
                primaryDecoder = NimbusJwtDecoder.withJwkSetUri(jwkSetUri)
                        .jwsAlgorithms(algorithms -> {
                            algorithms.add(SignatureAlgorithm.ES256);
                            algorithms.add(SignatureAlgorithm.RS256);
                        })
                        .build();
            } catch (Exception ex) {
                log.error("Failed to configure JWKS decoder: {}", ex.getMessage());
            }
        }

        if (primaryDecoder != null) {
            List<OAuth2TokenValidator<Jwt>> validators = new ArrayList<>();
            validators.add(new JwtTimestampValidator());
            validators.add(supabaseAudienceValidator());
            if (isConfiguredSupabaseProjectUrl()) {
                String cleanProjectUrl = supabaseProjectUrl.endsWith("/")
                        ? supabaseProjectUrl.substring(0, supabaseProjectUrl.length() - 1)
                        : supabaseProjectUrl.trim();
                validators.add(new JwtIssuerValidator(cleanProjectUrl + "/auth/v1"));
            }
            primaryDecoder.setJwtValidator(new DelegatingOAuth2TokenValidator<>(validators));
        }

        final NimbusJwtDecoder delegate = primaryDecoder;
        final boolean isDevProfile = environment != null && environment.acceptsProfiles(Profiles.of("dev"));

        if (delegate == null && !isDevProfile) {
            log.error("No valid JWT signature verification key or JWKS URI configured. Authentication will fail closed.");
        }

        return token -> {
            // 1. Always enforce cryptographic signature verification when a verifier is configured.
            if (delegate != null) {
                return delegate.decode(token);
            }

            // 2. Fail closed outside the explicit "dev" profile when verification config is missing.
            if (!isDevProfile) {
                throw new BadJwtException("JWT signature verification is not configured; refusing unverified token.");
            }

            // 3. Explicit "dev" profile fallback only (never active in default or production profiles).
            log.warn("Parsing unverified Supabase JWT claims because active profile includes 'dev' and no verifier is configured.");
            try {
                com.nimbusds.jwt.SignedJWT signedJwt = com.nimbusds.jwt.SignedJWT.parse(token);
                com.nimbusds.jwt.JWTClaimsSet claimsSet = signedJwt.getJWTClaimsSet();

                java.util.Date exp = claimsSet.getExpirationTime();
                if (exp != null && exp.before(new java.util.Date())) {
                    throw new BadJwtException("Supabase session token has expired");
                }

                Map<String, Object> headers = new HashMap<>(signedJwt.getHeader().toJSONObject());
                Map<String, Object> claims = new HashMap<>(claimsSet.getClaims());

                Instant issuedAt = claimsSet.getIssueTime() != null
                        ? claimsSet.getIssueTime().toInstant()
                        : Instant.now();
                Instant expiresAt = claimsSet.getExpirationTime() != null
                        ? claimsSet.getExpirationTime().toInstant()
                        : issuedAt.plusSeconds(3600);

                return new Jwt(token, issuedAt, expiresAt, headers, claims);
            } catch (BadJwtException bje) {
                throw bje;
            } catch (Exception parseEx) {
                log.warn("Failed to parse incoming token: {}", parseEx.getMessage());
                throw new BadJwtException("Invalid Supabase access token format: " + parseEx.getMessage(), parseEx);
            }
        };
    }

    private boolean isConfiguredSupabaseProjectUrl() {
        return supabaseProjectUrl != null
                && !supabaseProjectUrl.isBlank()
                && !supabaseProjectUrl.contains("placeholder.supabase.co")
                && !supabaseProjectUrl.contains("placeholder-project.supabase.co");
    }

    private OAuth2TokenValidator<Jwt> supabaseAudienceValidator() {
        return token -> {
            Collection<String> audiences = token.getAudience();
            if (audiences != null && audiences.contains("authenticated")) {
                return OAuth2TokenValidatorResult.success();
            }
            return OAuth2TokenValidatorResult.failure(new OAuth2Error(
                    "invalid_token",
                    "Missing or invalid Supabase audience claim ('authenticated' required).",
                    null
            ));
        };
    }
}

