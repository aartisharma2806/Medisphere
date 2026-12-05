package com.medisphere;

import com.nimbusds.jose.JWSAlgorithm;
import com.nimbusds.jose.JWSHeader;
import com.nimbusds.jose.PlainHeader;
import com.nimbusds.jose.crypto.MACSigner;
import com.nimbusds.jwt.JWTClaimsSet;
import com.nimbusds.jwt.PlainJWT;
import com.nimbusds.jwt.SignedJWT;
import com.medisphere.entity.Staff;
import com.medisphere.entity.User;
import com.medisphere.entity.UserRole;
import com.medisphere.repository.StaffRepository;
import com.medisphere.repository.UserRepository;
import com.medisphere.security.SecurityConfig;
import com.medisphere.security.SupabaseJwtAuthenticationConverter;
import com.medisphere.service.LaboratoryService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.mock.env.MockEnvironment;
import org.springframework.security.oauth2.jwt.BadJwtException;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.security.oauth2.jwt.JwtDecoder;
import org.springframework.test.context.TestPropertySource;
import org.springframework.test.util.ReflectionTestUtils;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.cors.CorsConfiguration;
import org.springframework.web.cors.UrlBasedCorsConfigurationSource;

import java.nio.charset.StandardCharsets;
import java.time.Instant;
import java.util.Date;
import java.util.Map;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

/**
 * Integration and security hardening tests for Phase A:
 * - ADMIN role preservation on /api/auth/me and /api/auth/sync-profile
 * - Blocking client-controlled user_metadata role escalation
 * - Separate ADMIN vs RECEPTIONIST RBAC enforcement
 * - LAB_STAFF and LABORATORY_STAFF authority support
 * - Receptionist denial on clinical endpoints
 * - Fail-closed JWT verification in production vs explicit dev profile fallback
 */
@SpringBootTest
@AutoConfigureMockMvc
@Transactional
@TestPropertySource(properties = {
        "spring.datasource.url=jdbc:h2:mem:medisphere_phase_a_sec;DB_CLOSE_DELAY=-1;MODE=PostgreSQL",
        "spring.datasource.username=sa",
        "spring.datasource.password=",
        "spring.jpa.database-platform=org.hibernate.dialect.H2Dialect",
        "spring.jpa.hibernate.ddl-auto=create-drop",
        "supabase.project.url=https://placeholder.supabase.co",
        "supabase.jwt.secret=mocksecretmocksecretmocksecretmocksecret32bytes",
        "spring.security.oauth2.resourceserver.jwt.jwk-set-uri=https://placeholder.supabase.co/auth/v1/.well-known/jwks.json",
        "supabase.service.role.key=",
        "resend.api.key="
})
class PhaseASecurityAndAuthTests {

    private static final String TEST_JWT_SECRET = "mocksecretmocksecretmocksecretmocksecret32bytes";

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private StaffRepository staffRepository;

    @Autowired
    private SupabaseJwtAuthenticationConverter jwtConverter;

    @Autowired
    private LaboratoryService laboratoryService;

    @BeforeEach
    void setUp() {
        staffRepository.deleteAll();
        userRepository.deleteAll();
    }

    private String signHs256Jwt(String secret, UUID subject, String email, Map<String, Object> extraClaims) throws Exception {
        JWTClaimsSet.Builder builder = new JWTClaimsSet.Builder()
                .subject(subject.toString())
                .audience("authenticated")
                .claim("email", email)
                .issueTime(new Date())
                .expirationTime(Date.from(Instant.now().plusSeconds(3600)));
        if (extraClaims != null) {
            extraClaims.forEach(builder::claim);
        }
        SignedJWT jwt = new SignedJWT(new JWSHeader(JWSAlgorithm.HS256), builder.build());
        jwt.sign(new MACSigner(secret.getBytes(StandardCharsets.UTF_8)));
        return jwt.serialize();
    }

    @Test
    @DisplayName("ADMIN role in profiles is preserved across /api/auth/me and /api/auth/sync-profile")
    void adminRolePreservedDuringAuthSync() throws Exception {
        UUID adminId = UUID.randomUUID();
        User admin = new User(adminId, "director.admin@medisphere.com", UserRole.ADMIN, "Hospital", "Director");
        admin.setIsActive(true);
        userRepository.saveAndFlush(admin);

        String token = signHs256Jwt(TEST_JWT_SECRET, adminId, "director.admin@medisphere.com",
                Map.of("app_metadata", Map.of("role", "ADMIN")));

        mockMvc.perform(get("/api/auth/me")
                .header("Authorization", "Bearer " + token)
                .accept(MediaType.APPLICATION_JSON))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.role").value("ADMIN"));

        mockMvc.perform(post("/api/auth/sync-profile")
                .header("Authorization", "Bearer " + token)
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"role\":\"RECEPTIONIST\",\"firstName\":\"Hospital\",\"lastName\":\"Director\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.role").value("ADMIN"));

        User persisted = userRepository.findById(adminId).orElseThrow();
        assertEquals(UserRole.ADMIN, persisted.getRole());

        // Separate ADMIN vs RECEPTIONIST RBAC
        mockMvc.perform(get("/api/admin/dashboard")
                .header("Authorization", "Bearer " + token))
                .andExpect(status().isOk());

        mockMvc.perform(get("/api/receptionist/patients")
                .header("Authorization", "Bearer " + token))
                .andExpect(status().isOk());
    }

    @Test
    @DisplayName("Client-editable user_metadata cannot elevate a user to ADMIN or DOCTOR")
    void userMetadataCannotEscalateRole() throws Exception {
        UUID userId = UUID.randomUUID();
        User patient = new User(userId, "user.meta.attacker@gmail.com", UserRole.PATIENT, "Attacker", "User");
        patient.setIsActive(true);
        userRepository.saveAndFlush(patient);

        String forgedMetadataToken = signHs256Jwt(TEST_JWT_SECRET, userId, "user.meta.attacker@gmail.com",
                Map.of("user_metadata", Map.of("role", "ADMIN")));

        mockMvc.perform(get("/api/admin/dashboard")
                .header("Authorization", "Bearer " + forgedMetadataToken))
                .andExpect(status().isForbidden());

        mockMvc.perform(post("/api/auth/sync-profile")
                .header("Authorization", "Bearer " + forgedMetadataToken)
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"firstName\":\"Attacker\",\"lastName\":\"User\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.role").value("PATIENT"));
    }

    @Test
    @DisplayName("RECEPTIONIST retains receptionist permissions, is denied /api/admin/**, and is excluded from clinical endpoints")
    void receptionistPermissionsAndClinicalExclusions() throws Exception {
        UUID recId = UUID.randomUUID();
        User rec = new User(recId, "frontdesk@medisphere.com", UserRole.RECEPTIONIST, "Front", "Desk");
        rec.setIsActive(true);
        userRepository.saveAndFlush(rec);

        String recToken = signHs256Jwt(TEST_JWT_SECRET, recId, "frontdesk@medisphere.com", Map.of());

        mockMvc.perform(get("/api/receptionist/patients")
                .header("Authorization", "Bearer " + recToken))
                .andExpect(status().isOk());

        mockMvc.perform(get("/api/admin/dashboard")
                .header("Authorization", "Bearer " + recToken))
                .andExpect(status().isForbidden());

        mockMvc.perform(get("/api/doctor/dashboard")
                .header("Authorization", "Bearer " + recToken))
                .andExpect(status().isForbidden());

        mockMvc.perform(get("/api/laboratory/dashboard")
                .header("Authorization", "Bearer " + recToken))
                .andExpect(status().isForbidden());
    }

    @Test
    @DisplayName("Both LAB_STAFF and LABORATORY_STAFF roles can access /api/laboratory/**")
    void labStaffAliasesBothAuthorized() throws Exception {
        UUID labUserId = UUID.randomUUID();
        User labUser = new User(labUserId, "lab.tech@medisphere.com", UserRole.LABORATORY_STAFF, "Ananya", "Rao");
        labUser.setIsActive(true);
        userRepository.saveAndFlush(labUser);

        String dbLabToken = signHs256Jwt(TEST_JWT_SECRET, labUserId, "lab.tech@medisphere.com", Map.of());
        mockMvc.perform(get("/api/laboratory/dashboard")
                .header("Authorization", "Bearer " + dbLabToken))
                .andExpect(status().isOk());

        UUID aliasUserId = UUID.randomUUID();
        String appMetaAliasToken = signHs256Jwt(TEST_JWT_SECRET, aliasUserId, "lab.alias@medisphere.com",
                Map.of("app_metadata", Map.of("role", "LAB_STAFF")));
        mockMvc.perform(get("/api/laboratory/dashboard")
                .header("Authorization", "Bearer " + appMetaAliasToken))
                .andExpect(status().isOk());

        // Verify legacy LAB_STAFF role value in UserRole enum maps correctly if queried
        assertEquals(UserRole.LABORATORY_STAFF, labUser.getRole());
        Staff s = new Staff(labUser, "LAB-TEST-01", "Pathology", UserRole.LABORATORY_STAFF);
        staffRepository.saveAndFlush(s);
        assertNotNull(laboratoryService.getDashboardOverview());
    }

    @Test
    @DisplayName("Unsigned (alg=none) and invalidly signed JWTs are rejected with 401 Unauthorized")
    void unsignedAndForgedJwtsRejected() throws Exception {
        UUID sub = UUID.randomUUID();
        JWTClaimsSet claims = new JWTClaimsSet.Builder()
                .subject(sub.toString())
                .claim("email", "fake.admin@medisphere.com")
                .claim("app_metadata", Map.of("role", "ADMIN"))
                .issueTime(new Date())
                .expirationTime(Date.from(Instant.now().plusSeconds(3600)))
                .build();
        String unsignedJwt = new PlainJWT(new PlainHeader(), claims).serialize();

        mockMvc.perform(get("/api/admin/dashboard")
                .header("Authorization", "Bearer " + unsignedJwt))
                .andExpect(status().isUnauthorized());

        String wrongSecretJwt = signHs256Jwt(
                "wrong-secret-wrong-secret-wrong-secret-wrong-secret",
                sub,
                "fake.admin@medisphere.com",
                Map.of("app_metadata", Map.of("role", "ADMIN"))
        );

        mockMvc.perform(get("/api/admin/dashboard")
                .header("Authorization", "Bearer " + wrongSecretJwt))
                .andExpect(status().isUnauthorized());
    }

    @Test
    @DisplayName("JwtDecoder fails closed outside 'dev' profile when verification config is absent, and allows unverified parse only in 'dev'")
    void jwtDecoderFailsClosedOutsideDevProfile() throws Exception {
        UrlBasedCorsConfigurationSource cors = new UrlBasedCorsConfigurationSource();
        cors.registerCorsConfiguration("/**", new CorsConfiguration());

        UUID sub = UUID.randomUUID();
        String wronglySignedToken = signHs256Jwt(
                "untrusted-signing-key-untrusted-signing-key-32bytes",
                sub,
                "patient@example.com",
                Map.of("app_metadata", Map.of("role", "PATIENT"))
        );

        SecurityConfig prodConfig = new SecurityConfig(jwtConverter, cors, new MockEnvironment().withProperty("dummy", "1"));
        ReflectionTestUtils.setField(prodConfig, "supabaseProjectUrl", "https://placeholder.supabase.co");
        ReflectionTestUtils.setField(prodConfig, "supabaseJwtSecret", "");
        ReflectionTestUtils.setField(prodConfig, "jwkSetUri", "https://placeholder.supabase.co/auth/v1/.well-known/jwks.json");

        JwtDecoder prodDecoder = prodConfig.jwtDecoder();
        assertThrows(BadJwtException.class, () -> prodDecoder.decode(wronglySignedToken));

        MockEnvironment devEnv = new MockEnvironment();
        devEnv.setActiveProfiles("dev");
        SecurityConfig devConfig = new SecurityConfig(jwtConverter, cors, devEnv);
        ReflectionTestUtils.setField(devConfig, "supabaseProjectUrl", "https://placeholder.supabase.co");
        ReflectionTestUtils.setField(devConfig, "supabaseJwtSecret", "");
        ReflectionTestUtils.setField(devConfig, "jwkSetUri", "https://placeholder.supabase.co/auth/v1/.well-known/jwks.json");

        JwtDecoder devDecoder = devConfig.jwtDecoder();
        Jwt decoded = devDecoder.decode(wronglySignedToken);
        assertEquals(sub.toString(), decoded.getSubject());
    }

    @Test
    @DisplayName("Unprovisioned users cannot gain RECEPTIONIST via body, user_metadata, or email heuristics")
    void unprovisionedUsersDefaultToPatientAndCannotClaimReceptionist() throws Exception {
        // 1. Client payload role=RECEPTIONIST -> ignored, provisioned as PATIENT
        UUID attacker1 = UUID.randomUUID();
        String token1 = signHs256Jwt(TEST_JWT_SECRET, attacker1, "aarti@medisphere.com", Map.of());

        mockMvc.perform(post("/api/auth/sync-profile")
                .header("Authorization", "Bearer " + token1)
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"role\":\"RECEPTIONIST\",\"firstName\":\"Aarti\",\"lastName\":\"Test\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.role").value("PATIENT"));

        assertEquals(UserRole.PATIENT, userRepository.findById(attacker1).orElseThrow().getRole());
        assertEquals(0, staffRepository.count());

        mockMvc.perform(get("/api/receptionist/patients")
                .header("Authorization", "Bearer " + token1))
                .andExpect(status().isForbidden());

        // 2. Client user_metadata.role=RECEPTIONIST + "receptionist" email substring -> still PATIENT
        UUID attacker2 = UUID.randomUUID();
        String token2 = signHs256Jwt(TEST_JWT_SECRET, attacker2, "attacker.receptionist@gmail.com",
                Map.of("user_metadata", Map.of("role", "RECEPTIONIST")));

        mockMvc.perform(get("/api/auth/me")
                .header("Authorization", "Bearer " + token2))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.role").value("PATIENT"));

        assertEquals(UserRole.PATIENT, userRepository.findById(attacker2).orElseThrow().getRole());
        assertEquals(0, staffRepository.count());

        mockMvc.perform(get("/api/receptionist/patients")
                .header("Authorization", "Bearer " + token2))
                .andExpect(status().isForbidden());
    }

    @Test
    @DisplayName("Configured Supabase project enforces strict JWT issuer (iss) and audience (aud) validation")
    void jwtDecoderEnforcesIssuerAndAudience() throws Exception {
        UrlBasedCorsConfigurationSource cors = new UrlBasedCorsConfigurationSource();
        cors.registerCorsConfiguration("/**", new CorsConfiguration());

        SecurityConfig strictConfig = new SecurityConfig(jwtConverter, cors, new MockEnvironment());
        ReflectionTestUtils.setField(strictConfig, "supabaseProjectUrl", "https://medisphere-live.supabase.co");
        ReflectionTestUtils.setField(strictConfig, "supabaseJwtSecret", TEST_JWT_SECRET);
        ReflectionTestUtils.setField(strictConfig, "jwkSetUri", "");

        JwtDecoder strictDecoder = strictConfig.jwtDecoder();
        UUID sub = UUID.randomUUID();

        String validToken = signHs256Jwt(TEST_JWT_SECRET, sub, "valid@medisphere.com",
                Map.of("iss", "https://medisphere-live.supabase.co/auth/v1", "aud", "authenticated"));
        Jwt decoded = strictDecoder.decode(validToken);
        assertEquals(sub.toString(), decoded.getSubject());

        String wrongAudToken = signHs256Jwt(TEST_JWT_SECRET, sub, "valid@medisphere.com",
                Map.of("iss", "https://medisphere-live.supabase.co/auth/v1", "aud", "anon"));
        assertThrows(BadJwtException.class, () -> strictDecoder.decode(wrongAudToken));

        String wrongIssToken = signHs256Jwt(TEST_JWT_SECRET, sub, "valid@medisphere.com",
                Map.of("iss", "https://attacker-project.supabase.co/auth/v1", "aud", "authenticated"));
        assertThrows(BadJwtException.class, () -> strictDecoder.decode(wrongIssToken));
    }
}

