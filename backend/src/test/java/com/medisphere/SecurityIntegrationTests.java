package com.medisphere;

import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.test.context.TestPropertySource;
import org.springframework.test.web.servlet.MockMvc;

import org.springframework.boot.test.mock.mockito.MockBean;
import com.medisphere.service.StaffService;
import com.medisphere.dto.AdminDashboardStatsDto;
import org.mockito.Mockito;

import java.util.Collections;
import java.util.UUID;

import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.jwt;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

/**
 * Integration tests verifying:
 * 1. Public health check availability without authentication (GET /api/health).
 * 2. Unauthenticated rejection (401 Unauthorized) on protected endpoints.
 * 3. Role-Based Access Control (403 Forbidden vs 200 OK) with JWT tokens.
 */
@SpringBootTest
@AutoConfigureMockMvc
@TestPropertySource(properties = {
    "spring.datasource.url=jdbc:postgresql://localhost:5432/testdb",
    "spring.datasource.username=postgres",
    "spring.datasource.password=test",
    "spring.jpa.database-platform=org.hibernate.dialect.PostgreSQLDialect",
    "spring.jpa.hibernate.ddl-auto=none",
    "supabase.project.url=https://placeholder.supabase.co",
    "supabase.jwt.secret=mocksecretmocksecretmocksecretmocksecret32bytes",
    "spring.security.oauth2.resourceserver.jwt.jwk-set-uri=https://placeholder.supabase.co/auth/v1/.well-known/jwks.json"
})
class SecurityIntegrationTests {

    @Autowired
    private MockMvc mockMvc;

    @MockBean
    private StaffService staffService;

    @MockBean
    private com.medisphere.service.ReceptionistService receptionistService;

    @MockBean
    private com.medisphere.service.PatientService patientService;

    @MockBean
    private com.medisphere.service.PatientPortalService patientPortalService;

    @MockBean
    private com.medisphere.service.DoctorService doctorService;


    @Test
    @DisplayName("GET /api/health returns HTTP 200 UP without authentication")
    void healthEndpointIsPublic() throws Exception {
        mockMvc.perform(get("/api/health")
                .accept(MediaType.APPLICATION_JSON))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("UP"))
                .andExpect(jsonPath("$.application").value("MediSphere — Hospital Management System REST API"));
    }

    @Test
    @DisplayName("GET / returns HTTP 200 ONLINE without authentication when JSON is requested")
    void rootEndpointIsPublic() throws Exception {
        mockMvc.perform(get("/")
                .accept(MediaType.APPLICATION_JSON))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("ONLINE"));
    }

    @Test
    @DisplayName("GET / serves HTML (not JSON or 406) for browser and strict HTML Accept headers")
    void rootEndpointServesHtmlForBrowserAccept() throws Exception {
        mockMvc.perform(get("/")
                .accept(MediaType.TEXT_HTML, MediaType.APPLICATION_XHTML_XML, MediaType.APPLICATION_XML, MediaType.ALL))
                .andExpect(status().isOk())
                .andExpect(content().contentTypeCompatibleWith(MediaType.TEXT_HTML));

        mockMvc.perform(get("/")
                .accept(MediaType.TEXT_HTML))
                .andExpect(status().isOk())
                .andExpect(content().contentTypeCompatibleWith(MediaType.TEXT_HTML));
    }

    @Test
    @DisplayName("GET /api/admin/dashboard rejects unauthenticated request with 401 Unauthorized")
    void protectedEndpointRejectsUnauthenticated() throws Exception {
        mockMvc.perform(get("/api/admin/dashboard")
                .accept(MediaType.APPLICATION_JSON))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.error").value("UNAUTHORIZED"))
                .andExpect(jsonPath("$.status").value(401));
    }

    @Test
    @DisplayName("GET /api/auth/me rejects unauthenticated request with 401 Unauthorized")
    void authMeRejectsUnauthenticated() throws Exception {
        mockMvc.perform(get("/api/auth/me")
                .accept(MediaType.APPLICATION_JSON))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.error").value("UNAUTHORIZED"))
                .andExpect(jsonPath("$.status").value(401));
    }

    @Test
    @DisplayName("GET /api/admin/dashboard rejects Patient role with 403 Forbidden")
    void adminEndpointForbidsPatientRole() throws Exception {
        UUID testUserId = UUID.randomUUID();
        mockMvc.perform(get("/api/admin/dashboard")
                .with(jwt().jwt(jwt -> jwt
                        .subject(testUserId.toString())
                        .claim("email", "patient@medisphere.org")
                        .claim("aud", "authenticated")
                ).authorities(new SimpleGrantedAuthority("ROLE_PATIENT")))
                .accept(MediaType.APPLICATION_JSON))
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.error").value("FORBIDDEN"))
                .andExpect(jsonPath("$.status").value(403));
    }

    @Test
    @DisplayName("GET /api/admin/dashboard succeeds with 200 OK for Admin role")
    void adminEndpointPermitsAdminRole() throws Exception {
        UUID testUserId = UUID.randomUUID();
        Mockito.when(staffService.getDashboardStatistics()).thenReturn(
                new AdminDashboardStatsDto(10, 5, 3, 25, 18, 0, 18, 2, Collections.emptyList())
        );

        mockMvc.perform(get("/api/admin/dashboard")
                .with(jwt().jwt(jwt -> jwt
                        .subject(testUserId.toString())
                        .claim("email", "admin@medisphere.org")
                        .claim("aud", "authenticated")
                ).authorities(new SimpleGrantedAuthority("ROLE_ADMIN")))
                .accept(MediaType.APPLICATION_JSON))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.success").value(true));
    }

    @Test
    @DisplayName("GET /api/doctor/dashboard succeeds with 200 OK for Doctor role")
    void doctorEndpointPermitsDoctorRole() throws Exception {
        UUID testUserId = UUID.randomUUID();
        com.medisphere.dto.DoctorDashboardDto mockDoctorDashboard = new com.medisphere.dto.DoctorDashboardDto();
        mockDoctorDashboard.setDoctorId(UUID.randomUUID());
        mockDoctorDashboard.setDoctorName("Dr. Practitioner");
        Mockito.when(doctorService.getDashboardOverview(Mockito.any()))
                .thenReturn(mockDoctorDashboard);

        mockMvc.perform(get("/api/doctor/dashboard")
                .with(jwt().jwt(jwt -> jwt
                        .subject(testUserId.toString())
                        .claim("email", "doctor@medisphere.org")
                        .claim("aud", "authenticated")
                ).authorities(new SimpleGrantedAuthority("ROLE_DOCTOR")))
                .accept(MediaType.APPLICATION_JSON))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.success").value(true));
    }

    @Test
    @DisplayName("GET /api/receptionist/dashboard succeeds with 200 OK for Receptionist role")
    void receptionistEndpointPermitsReceptionistRole() throws Exception {
        UUID testUserId = UUID.randomUUID();
        Mockito.when(receptionistService.getDashboardOverview()).thenReturn(
                new com.medisphere.dto.ReceptionistDashboardDto(
                        10, 5, 2, 1, 2, 0, 4, 3, Collections.emptyList(), Collections.emptyList())
        );
        mockMvc.perform(get("/api/receptionist/dashboard")
                .with(jwt().jwt(jwt -> jwt
                        .subject(testUserId.toString())
                        .claim("email", "receptionist@medisphere.org")
                        .claim("aud", "authenticated")
                ).authorities(new SimpleGrantedAuthority("ROLE_RECEPTIONIST")))
                .accept(MediaType.APPLICATION_JSON))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.success").value(true));
    }


    @Test
    @DisplayName("GET /api/receptionist/dashboard rejects Patient role with 403 Forbidden")
    void receptionistEndpointForbidsPatientRole() throws Exception {
        UUID testUserId = UUID.randomUUID();
        mockMvc.perform(get("/api/receptionist/dashboard")
                .with(jwt().jwt(jwt -> jwt
                        .subject(testUserId.toString())
                        .claim("email", "patient@medisphere.org")
                        .claim("aud", "authenticated")
                ).authorities(new SimpleGrantedAuthority("ROLE_PATIENT")))
                .accept(MediaType.APPLICATION_JSON))
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.error").value("FORBIDDEN"))
                .andExpect(jsonPath("$.status").value(403));
    }

    @Test
    @DisplayName("GET /api/doctor/dashboard rejects Patient role with 403 Forbidden")
    void doctorEndpointForbidsPatientRole() throws Exception {
        UUID testUserId = UUID.randomUUID();
        mockMvc.perform(get("/api/doctor/dashboard")
                .with(jwt().jwt(jwt -> jwt
                        .subject(testUserId.toString())
                        .claim("email", "patient@medisphere.org")
                        .claim("aud", "authenticated")
                ).authorities(new SimpleGrantedAuthority("ROLE_PATIENT")))
                .accept(MediaType.APPLICATION_JSON))
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.error").value("FORBIDDEN"))
                .andExpect(jsonPath("$.status").value(403));
    }

    @Test
    @DisplayName("GET /api/admin/dashboard rejects invalid or malformed bearer token with 401 Unauthorized")
    void protectedEndpointRejectsInvalidToken() throws Exception {
        mockMvc.perform(get("/api/admin/dashboard")
                .header("Authorization", "Bearer invalid.fake.token")
                .accept(MediaType.APPLICATION_JSON))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.error").value("UNAUTHORIZED"))
                .andExpect(jsonPath("$.status").value(401));
    }

    @Test
    @DisplayName("GET /api/patient/dashboard rejects unauthenticated request with 401 Unauthorized")
    void patientEndpointRejectsUnauthenticated() throws Exception {
        mockMvc.perform(get("/api/patient/dashboard")
                .accept(MediaType.APPLICATION_JSON))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.error").value("UNAUTHORIZED"))
                .andExpect(jsonPath("$.status").value(401));
    }

    @Test
    @DisplayName("GET /api/patient/dashboard succeeds with 200 OK for Patient role")
    void patientEndpointPermitsPatientRole() throws Exception {
        UUID testUserId = UUID.randomUUID();
        com.medisphere.dto.PatientDashboardDto mockDashboard = new com.medisphere.dto.PatientDashboardDto(
                UUID.randomUUID(),
                "PAT-00001",
                "Test Patient",
                "patient@medisphere.org",
                true,
                1,
                0,
                0,
                0,
                null,
                Collections.emptyList()
        );

        Mockito.when(patientPortalService.getDashboard(Mockito.any()))
                .thenReturn(mockDashboard);

        mockMvc.perform(get("/api/patient/dashboard")
                .with(jwt().jwt(jwt -> jwt
                        .subject(testUserId.toString())
                        .claim("email", "patient@medisphere.org")
                        .claim("aud", "authenticated")
                ).authorities(new SimpleGrantedAuthority("ROLE_PATIENT")))
                .accept(MediaType.APPLICATION_JSON))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.success").value(true))
                .andExpect(jsonPath("$.data.patientCode").value("PAT-00001"));
    }

    @Test
    @DisplayName("GET /api/patient/dashboard rejects Doctor role with 403 Forbidden")
    void patientEndpointForbidsDoctorRole() throws Exception {
        UUID testUserId = UUID.randomUUID();
        mockMvc.perform(get("/api/patient/dashboard")
                .with(jwt().jwt(jwt -> jwt
                        .subject(testUserId.toString())
                        .claim("email", "doctor@medisphere.org")
                        .claim("aud", "authenticated")
                ).authorities(new SimpleGrantedAuthority("ROLE_DOCTOR")))
                .accept(MediaType.APPLICATION_JSON))
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.error").value("FORBIDDEN"))
                .andExpect(jsonPath("$.status").value(403));
    }

    @Test
    @DisplayName("GET /api/patient/dashboard rejects Receptionist role with 403 Forbidden")
    void patientEndpointForbidsReceptionistRole() throws Exception {
        UUID testUserId = UUID.randomUUID();
        mockMvc.perform(get("/api/patient/dashboard")
                .with(jwt().jwt(jwt -> jwt
                        .subject(testUserId.toString())
                        .claim("email", "receptionist@medisphere.org")
                        .claim("aud", "authenticated")
                ).authorities(new SimpleGrantedAuthority("ROLE_RECEPTIONIST")))
                .accept(MediaType.APPLICATION_JSON))
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.error").value("FORBIDDEN"))
                .andExpect(jsonPath("$.status").value(403));
    }

    @Test
    @DisplayName("GET /api/patient/profile auto-provisions and returns patient profile for Google-authenticated user")
    void patientProfileAutoProvisionsOnGet() throws Exception {
        UUID testUserId = UUID.randomUUID();
        com.medisphere.dto.PatientResponseDto mockPatient = new com.medisphere.dto.PatientResponseDto();
        mockPatient.setId(UUID.randomUUID());
        mockPatient.setPatientCode("PAT-00002");
        mockPatient.setFullName("Google Patient");
        mockPatient.setEmail("google.patient@gmail.com");
        mockPatient.setIsProfileComplete(false);

        Mockito.when(patientService.getOrProvisionPatient(Mockito.eq(testUserId), Mockito.eq("google.patient@gmail.com"), Mockito.any(), Mockito.any()))
                .thenReturn(mockPatient);

        mockMvc.perform(get("/api/patient/profile")
                .with(jwt().jwt(jwt -> jwt
                        .subject(testUserId.toString())
                        .claim("email", "google.patient@gmail.com")
                        .claim("aud", "authenticated")
                ).authorities(new SimpleGrantedAuthority("ROLE_PATIENT")))
                .accept(MediaType.APPLICATION_JSON))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.success").value(true))
                .andExpect(jsonPath("$.data.patientCode").value("PAT-00002"))
                .andExpect(jsonPath("$.data.isProfileComplete").value(false));
    }

    @Test
    @DisplayName("POST /api/patient/complete-profile updates patient demographic info")
    void patientCompleteProfileSucceeds() throws Exception {
        UUID testUserId = UUID.randomUUID();
        com.medisphere.dto.PatientResponseDto updatedPatient = new com.medisphere.dto.PatientResponseDto();
        updatedPatient.setId(UUID.randomUUID());
        updatedPatient.setPatientCode("PAT-00002");
        updatedPatient.setFullName("Jane Doe");
        updatedPatient.setEmail("jane.doe@gmail.com");
        updatedPatient.setIsProfileComplete(true);

        Mockito.when(patientService.completePatientProfile(Mockito.eq(testUserId), Mockito.eq("jane.doe@gmail.com"), Mockito.any()))
                .thenReturn(updatedPatient);

        String payload = """
            {
                "firstName": "Jane",
                "lastName": "Doe",
                "phoneNumber": "+1234567890",
                "dateOfBirth": "1995-05-15",
                "gender": "Female",
                "addressLine": "123 Health Ave, Suite 4B",
                "emergencyContactName": "John Doe",
                "emergencyContactPhone": "+1987654321",
                "bloodGroup": "O+"
            }
            """;

        mockMvc.perform(org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post("/api/patient/complete-profile")
                .with(jwt().jwt(jwt -> jwt
                        .subject(testUserId.toString())
                        .claim("email", "jane.doe@gmail.com")
                        .claim("aud", "authenticated")
                ).authorities(new SimpleGrantedAuthority("ROLE_PATIENT")))
                .contentType(MediaType.APPLICATION_JSON)
                .content(payload)
                .accept(MediaType.APPLICATION_JSON))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.success").value(true))
                .andExpect(jsonPath("$.data.isProfileComplete").value(true));
    }

    @Test
    @DisplayName("Phase 4 Patient endpoints reject unauthenticated and non-PATIENT roles cleanly")
    void phase4EndpointsEnforceStrictPatientRbac() throws Exception {
        UUID apptId = UUID.randomUUID();
        UUID doctorId = UUID.randomUUID();

        mockMvc.perform(get("/api/patient/doctors").accept(MediaType.APPLICATION_JSON))
                .andExpect(status().isUnauthorized());
        mockMvc.perform(get("/api/patient/appointments").accept(MediaType.APPLICATION_JSON))
                .andExpect(status().isUnauthorized());
        mockMvc.perform(put("/api/patient/appointments/" + apptId + "/cancel")
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"reason\":\"Schedule conflict\"}"))
                .andExpect(status().isUnauthorized());

        for (String staffRole : java.util.List.of("ROLE_DOCTOR", "ROLE_RECEPTIONIST", "ROLE_LAB_STAFF", "ROLE_ADMIN")) {
            mockMvc.perform(get("/api/patient/doctors/" + doctorId)
                    .with(jwt().jwt(jwt -> jwt.subject(UUID.randomUUID().toString()))
                            .authorities(new SimpleGrantedAuthority(staffRole)))
                    .accept(MediaType.APPLICATION_JSON))
                    .andExpect(status().isForbidden());

            mockMvc.perform(put("/api/patient/appointments/" + apptId + "/reschedule")
                    .with(jwt().jwt(jwt -> jwt.subject(UUID.randomUUID().toString()))
                            .authorities(new SimpleGrantedAuthority(staffRole)))
                    .contentType(MediaType.APPLICATION_JSON)
                    .content("{\"appointmentDate\":\"2030-01-15\",\"appointmentTime\":\"10:00 AM\"}"))
                    .andExpect(status().isForbidden());
        }
    }

    @Test
    @DisplayName("Phase 4 Patient controller permits PATIENT role, forwards filters, and enforces DTO @Valid rules")
    void phase4EndpointsPermitPatientAndValidateReasonLength() throws Exception {
        UUID testUserId = UUID.randomUUID();
        UUID apptId = UUID.randomUUID();

        com.medisphere.dto.PatientDoctorDto mockDoctor = new com.medisphere.dto.PatientDoctorDto(
                UUID.randomUUID(), "Dr. Elena Vance", "Cardiology", "MBBS, MD", 150.0, true, "Senior Cardiologist");
        Mockito.when(patientPortalService.getDoctorDirectory("Cardiology", "Elena", true))
                .thenReturn(java.util.List.of(mockDoctor));

        com.medisphere.dto.AppointmentResponseDto mockAppt = new com.medisphere.dto.AppointmentResponseDto();
        mockAppt.setId(apptId);
        mockAppt.setAppointmentNumber("APT-00901");
        mockAppt.setStatus("CANCELLED");
        Mockito.when(patientPortalService.getMyAppointments(Mockito.any()))
                .thenReturn(java.util.List.of(mockAppt));
        Mockito.when(patientPortalService.cancelAppointment(Mockito.any(), Mockito.eq(apptId), Mockito.eq("Work travel")))
                .thenReturn(mockAppt);

        mockMvc.perform(get("/api/patient/doctors")
                .param("specialization", "Cardiology")
                .param("search", "Elena")
                .param("available", "true")
                .with(jwt().jwt(jwt -> jwt.subject(testUserId.toString()))
                        .authorities(new SimpleGrantedAuthority("ROLE_PATIENT")))
                .accept(MediaType.APPLICATION_JSON))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data[0].fullName").value("Dr. Elena Vance"));

        mockMvc.perform(get("/api/patient/appointments")
                .with(jwt().jwt(jwt -> jwt.subject(testUserId.toString()))
                        .authorities(new SimpleGrantedAuthority("ROLE_PATIENT")))
                .accept(MediaType.APPLICATION_JSON))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data[0].appointmentNumber").value("APT-00901"));

        mockMvc.perform(put("/api/patient/appointments/" + apptId + "/cancel")
                .with(jwt().jwt(jwt -> jwt.subject(testUserId.toString()))
                        .authorities(new SimpleGrantedAuthority("ROLE_PATIENT")))
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"reason\":\"Work travel\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.status").value("CANCELLED"));

        // Oversized reason (>300 chars) rejected by Bean Validation
        String oversizedReason = "{\"reason\":\"" + "x".repeat(305) + "\"}";
        mockMvc.perform(put("/api/patient/appointments/" + apptId + "/cancel")
                .with(jwt().jwt(jwt -> jwt.subject(testUserId.toString()))
                        .authorities(new SimpleGrantedAuthority("ROLE_PATIENT")))
                .contentType(MediaType.APPLICATION_JSON)
                .content(oversizedReason))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.error").value("Validation Error"));
    }

    @Test
    @DisplayName("Phase 5 Records & Prescriptions: enforces authentication, PATIENT-only read-only access, and blocks patient mutations")
    void phase5RecordsAndPrescriptionsEnforceRbacAndReadOnlyAccess() throws Exception {
        UUID testUserId = UUID.randomUUID();
        UUID recordId = UUID.randomUUID();
        UUID rxId = UUID.randomUUID();

        // 1. Unauthenticated requests rejected with 401
        mockMvc.perform(get("/api/patient/records").accept(MediaType.APPLICATION_JSON))
                .andExpect(status().isUnauthorized());
        mockMvc.perform(get("/api/patient/records/" + recordId).accept(MediaType.APPLICATION_JSON))
                .andExpect(status().isUnauthorized());
        mockMvc.perform(get("/api/patient/prescriptions").accept(MediaType.APPLICATION_JSON))
                .andExpect(status().isUnauthorized());
        mockMvc.perform(get("/api/patient/prescriptions/" + rxId).accept(MediaType.APPLICATION_JSON))
                .andExpect(status().isUnauthorized());

        // 2. Non-PATIENT roles forbidden from /api/patient/records & /api/patient/prescriptions
        for (String nonPatientRole : java.util.List.of("ROLE_DOCTOR", "ROLE_RECEPTIONIST", "ROLE_LAB_STAFF", "ROLE_ADMIN")) {
            mockMvc.perform(get("/api/patient/records")
                    .with(jwt().jwt(jwt -> jwt.subject(UUID.randomUUID().toString()))
                            .authorities(new SimpleGrantedAuthority(nonPatientRole))))
                    .andExpect(status().isForbidden());

            mockMvc.perform(get("/api/patient/prescriptions")
                    .with(jwt().jwt(jwt -> jwt.subject(UUID.randomUUID().toString()))
                            .authorities(new SimpleGrantedAuthority(nonPatientRole))))
                    .andExpect(status().isForbidden());
        }

        // 3. Authenticated PATIENT can read records and prescriptions
        com.medisphere.dto.PatientMedicalRecordDto recDto = new com.medisphere.dto.PatientMedicalRecordDto();
        recDto.setId(recordId);
        recDto.setRecordCode("REC-11223344");
        recDto.setDiagnosis("Seasonal Allergy");
        Mockito.when(patientPortalService.getMyMedicalRecords(Mockito.any(), Mockito.any(), Mockito.any(), Mockito.any()))
                .thenReturn(java.util.List.of(recDto));

        com.medisphere.dto.PatientPrescriptionDto rxDto = new com.medisphere.dto.PatientPrescriptionDto();
        rxDto.setId(rxId);
        rxDto.setPrescriptionCode("RX-55667788");
        rxDto.setMedicationName("Cetirizine");
        rxDto.setDosage("10 mg");
        Mockito.when(patientPortalService.getMyPrescriptions(Mockito.any(), Mockito.any(), Mockito.any()))
                .thenReturn(java.util.List.of(rxDto));

        mockMvc.perform(get("/api/patient/records")
                .with(jwt().jwt(jwt -> jwt.subject(testUserId.toString()))
                        .authorities(new SimpleGrantedAuthority("ROLE_PATIENT"))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data[0].diagnosis").value("Seasonal Allergy"));

        mockMvc.perform(get("/api/patient/prescriptions")
                .with(jwt().jwt(jwt -> jwt.subject(testUserId.toString()))
                        .authorities(new SimpleGrantedAuthority("ROLE_PATIENT"))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data[0].medicationName").value("Cetirizine"));

        // 4. Read-only enforcement: patients cannot create or modify medical records or prescriptions
        mockMvc.perform(post("/api/patient/records")
                .with(jwt().jwt(jwt -> jwt.subject(testUserId.toString()))
                        .authorities(new SimpleGrantedAuthority("ROLE_PATIENT")))
                .contentType(MediaType.APPLICATION_JSON)
                .content("{}"))
                .andExpect(status().isMethodNotAllowed());

        mockMvc.perform(put("/api/patient/records/" + recordId)
                .with(jwt().jwt(jwt -> jwt.subject(testUserId.toString()))
                        .authorities(new SimpleGrantedAuthority("ROLE_PATIENT")))
                .contentType(MediaType.APPLICATION_JSON)
                .content("{}"))
                .andExpect(status().isMethodNotAllowed());

        mockMvc.perform(post("/api/patient/prescriptions")
                .with(jwt().jwt(jwt -> jwt.subject(testUserId.toString()))
                        .authorities(new SimpleGrantedAuthority("ROLE_PATIENT")))
                .contentType(MediaType.APPLICATION_JSON)
                .content("{}"))
                .andExpect(status().isMethodNotAllowed());

        mockMvc.perform(delete("/api/patient/prescriptions/" + rxId)
                .with(jwt().jwt(jwt -> jwt.subject(testUserId.toString()))
                        .authorities(new SimpleGrantedAuthority("ROLE_PATIENT"))))
                .andExpect(status().isMethodNotAllowed());

        // 5. Patient role cannot call Doctor consultation/prescription creation endpoints
        mockMvc.perform(post("/api/doctor/consultations")
                .with(jwt().jwt(jwt -> jwt.subject(testUserId.toString()))
                        .authorities(new SimpleGrantedAuthority("ROLE_PATIENT")))
                .contentType(MediaType.APPLICATION_JSON)
                .content("{}"))
                .andExpect(status().isForbidden());

        mockMvc.perform(post("/api/doctor/prescriptions")
                .with(jwt().jwt(jwt -> jwt.subject(testUserId.toString()))
                        .authorities(new SimpleGrantedAuthority("ROLE_PATIENT")))
                .contentType(MediaType.APPLICATION_JSON)
                .content("{}"))
                .andExpect(status().isForbidden());
    }
}
