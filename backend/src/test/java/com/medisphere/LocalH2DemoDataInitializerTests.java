package com.medisphere;

import com.medisphere.config.DataSourceConfig;
import com.medisphere.config.LocalH2DemoDataInitializer;
import com.medisphere.entity.UserRole;
import com.medisphere.repository.*;
import com.nimbusds.jose.JWSAlgorithm;
import com.nimbusds.jose.JWSHeader;
import com.nimbusds.jose.crypto.MACSigner;
import com.nimbusds.jwt.JWTClaimsSet;
import com.nimbusds.jwt.SignedJWT;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.annotation.DirtiesContext;
import org.springframework.test.context.TestPropertySource;
import org.springframework.test.web.servlet.MockMvc;

import java.nio.charset.StandardCharsets;
import java.time.Instant;
import java.util.Date;
import java.util.UUID;

import static org.hamcrest.Matchers.*;
import static org.junit.jupiter.api.Assertions.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

/**
 * Integration tests for LocalH2DemoDataInitializer when DataSourceConfig falls back
 * to the local H2 demo database (placeholder PostgreSQL password).
 */
@SpringBootTest
@AutoConfigureMockMvc
@DirtiesContext(classMode = DirtiesContext.ClassMode.AFTER_CLASS)
@TestPropertySource(properties = {
        "spring.datasource.url=jdbc:postgresql://localhost:5432/unused_demo",
        "spring.datasource.username=postgres",
        "spring.datasource.password=your-supabase-db-password",
        "spring.jpa.database-platform=org.hibernate.dialect.H2Dialect",
        "spring.jpa.hibernate.ddl-auto=create-drop",
        "supabase.project.url=https://placeholder.supabase.co",
        "supabase.jwt.secret=mocksecretmocksecretmocksecretmocksecret32bytes",
        "spring.security.oauth2.resourceserver.jwt.jwk-set-uri=https://placeholder.supabase.co/auth/v1/.well-known/jwks.json",
        "supabase.service.role.key=",
        "resend.api.key="
})
class LocalH2DemoDataInitializerTests {

    private static final String TEST_JWT_SECRET = "mocksecretmocksecretmocksecretmocksecret32bytes";

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private DataSourceConfig dataSourceConfig;

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private StaffRepository staffRepository;

    @Autowired
    private DoctorRepository doctorRepository;

    @Autowired
    private PatientRepository patientRepository;

    @Autowired
    private AppointmentRepository appointmentRepository;

    @Autowired
    private ConsultationRepository consultationRepository;

    @Autowired
    private PrescriptionRepository prescriptionRepository;

    @Autowired
    private LabReportRepository labReportRepository;

    private String signToken(UUID userId, String email) throws Exception {
        Instant now = Instant.now();
        JWTClaimsSet claims = new JWTClaimsSet.Builder()
                .subject(userId.toString())
                .claim("email", email)
                .audience("authenticated")
                .issuer("https://placeholder.supabase.co/auth/v1")
                .issueTime(Date.from(now))
                .expirationTime(Date.from(now.plusSeconds(3600)))
                .build();
        SignedJWT signedJwt = new SignedJWT(new JWSHeader(JWSAlgorithm.HS256), claims);
        signedJwt.sign(new MACSigner(TEST_JWT_SECRET.getBytes(StandardCharsets.UTF_8)));
        return signedJwt.serialize();
    }

    @Test
    @DisplayName("H2 fallback seeds demo data across all roles and rebinds verified demo JWT UIDs cleanly")
    void h2FallbackSeedsDemoDatasetAndRebindsAuthenticatedDemoUsers() throws Exception {
        assertTrue(dataSourceConfig.isUsingH2Fallback());
        assertTrue(doctorRepository.count() >= 2);
        assertTrue(patientRepository.count() >= 2);
        assertTrue(appointmentRepository.count() >= 3);
        assertTrue(consultationRepository.count() >= 1);
        assertTrue(prescriptionRepository.count() >= 1);
        assertTrue(labReportRepository.count() >= 4);

        // Staff ID lookup resolves before login
        mockMvc.perform(post("/api/public/auth/resolve-staff-identity")
                .contentType("application/json")
                .content("{\"identifier\":\"DOC-1001\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.email").value(LocalH2DemoDataInitializer.DEMO_DOCTOR_EMAIL));

        // 1. Doctor login with fresh Supabase Auth UID (no app_metadata) -> rebinds & accesses Doctor Dashboard
        UUID realDoctorUid = UUID.randomUUID();
        String docToken = signToken(realDoctorUid, LocalH2DemoDataInitializer.DEMO_DOCTOR_EMAIL);
        mockMvc.perform(get("/api/auth/me").header("Authorization", "Bearer " + docToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.role").value("DOCTOR"));
        assertTrue(doctorRepository.findByUserId(realDoctorUid).isPresent());
        mockMvc.perform(get("/api/doctor/dashboard").header("Authorization", "Bearer " + docToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.totalAssignedPatientsCount", greaterThanOrEqualTo(1)))
                .andExpect(jsonPath("$.data.completedConsultationsCount", greaterThanOrEqualTo(1)));

        // 2. Receptionist login (`aarti@medisphere.com`) -> rebinds as RECEPTIONIST (not ADMIN) & accesses Receptionist Dashboard
        UUID realRecUid = UUID.randomUUID();
        String recToken = signToken(realRecUid, LocalH2DemoDataInitializer.DEMO_RECEPTIONIST_EMAIL);
        mockMvc.perform(get("/api/auth/me").header("Authorization", "Bearer " + recToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.role").value("RECEPTIONIST"));
        mockMvc.perform(get("/api/receptionist/dashboard").header("Authorization", "Bearer " + recToken))
                .andExpect(status().isOk());
        mockMvc.perform(get("/api/admin/dashboard").header("Authorization", "Bearer " + recToken))
                .andExpect(status().isForbidden());

        // 3. Laboratory login -> rebinds as LABORATORY_STAFF & accesses Lab Dashboard
        UUID realLabUid = UUID.randomUUID();
        String labToken = signToken(realLabUid, LocalH2DemoDataInitializer.DEMO_LAB_EMAIL);
        mockMvc.perform(get("/api/auth/me").header("Authorization", "Bearer " + labToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.role").value("LABORATORY_STAFF"));
        mockMvc.perform(get("/api/laboratory/dashboard").header("Authorization", "Bearer " + labToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.totalRequests", greaterThanOrEqualTo(4)));

        // 4. Demo Patient login -> rebinds PAT-1001 & accesses Patient Dashboard
        UUID realPatUid = UUID.randomUUID();
        String patToken = signToken(realPatUid, LocalH2DemoDataInitializer.DEMO_PATIENT_EMAIL);
        mockMvc.perform(get("/api/auth/me").header("Authorization", "Bearer " + patToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.role").value("PATIENT"));
        assertTrue(patientRepository.findByUserId(realPatUid).isPresent());
        mockMvc.perform(get("/api/patient/dashboard").header("Authorization", "Bearer " + patToken))
                .andExpect(status().isOk());

        // 5. Non-demo outsider email still initializes safely as PATIENT only
        UUID outsiderUid = UUID.randomUUID();
        String outsiderToken = signToken(outsiderUid, "random.outsider@gmail.com");
        mockMvc.perform(get("/api/auth/me").header("Authorization", "Bearer " + outsiderToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.role").value("PATIENT"));
        assertEquals(UserRole.PATIENT, userRepository.findById(outsiderUid).orElseThrow().getRole());
        assertTrue(staffRepository.findByUserId(outsiderUid).isEmpty());
    }
}

