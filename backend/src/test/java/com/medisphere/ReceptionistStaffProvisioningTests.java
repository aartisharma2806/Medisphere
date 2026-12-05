package com.medisphere;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.medisphere.entity.Staff;
import com.medisphere.entity.UserRole;
import com.medisphere.repository.DoctorRepository;
import com.medisphere.repository.StaffRepository;
import com.medisphere.repository.UserRepository;
import com.medisphere.service.SupabaseAuthAdminClient;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.mock.mockito.MockBean;
import org.springframework.http.MediaType;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.test.context.TestPropertySource;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.transaction.annotation.Transactional;

import java.util.LinkedHashMap;
import java.util.Map;
import java.util.UUID;

import static org.hamcrest.Matchers.*;
import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.when;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.jwt;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

/**
 * End-to-end integration tests for POST /api/receptionist/staff against real Spring MVC validation,
 * StaffService provisioning logic, GlobalExceptionHandler, and H2 PostgreSQL-mode JPA repositories.
 */
@SpringBootTest
@AutoConfigureMockMvc
@Transactional
@TestPropertySource(properties = {
    "spring.datasource.url=jdbc:h2:mem:medisphere_staff_provisioning_it;DB_CLOSE_DELAY=-1;MODE=PostgreSQL",
    "spring.datasource.username=sa",
    "spring.datasource.password=",
    "spring.jpa.database-platform=org.hibernate.dialect.H2Dialect",
    "spring.jpa.hibernate.ddl-auto=create-drop",
    "supabase.project.url=https://placeholder.supabase.co",
    "supabase.jwt.secret=mocksecretmocksecretmocksecretmocksecret32bytes",
    "supabase.service.role.key=",
    "resend.api.key=",
    "medisphere.app.url=http://localhost:5173",
    "spring.security.oauth2.resourceserver.jwt.jwk-set-uri=https://placeholder.supabase.co/auth/v1/.well-known/jwks.json"
})
class ReceptionistStaffProvisioningTests {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @Autowired
    private DoctorRepository doctorRepository;

    @Autowired
    private StaffRepository staffRepository;

    @Autowired
    private UserRepository userRepository;

    @MockBean
    private SupabaseAuthAdminClient supabaseAuthAdminClient;

    @BeforeEach
    void cleanDb() {
        doctorRepository.deleteAll();
        staffRepository.deleteAll();
        userRepository.deleteAll();
        when(supabaseAuthAdminClient.createAndInviteStaffAccount(any(), any(), any(), any(), any(), any()))
                .thenAnswer(inv -> new SupabaseAuthAdminClient.SupabaseInviteResult(
                        UUID.randomUUID(),
                        "https://supabase.example.com/invite/" + inv.getArgument(0)
                ));
        when(supabaseAuthAdminClient.deleteAuthUser(any())).thenReturn(true);
    }

    private Map<String, Object> buildDoctorPayload(String staffId, String firstName, String lastName, String email) {
        Map<String, Object> payload = new LinkedHashMap<>();
        payload.put("firstName", firstName);
        payload.put("lastName", lastName);
        payload.put("fullName", firstName + " " + lastName);
        payload.put("dateOfBirth", "1988-04-12");
        payload.put("age", 38);
        payload.put("gender", "Male");
        payload.put("email", email);
        payload.put("phoneNumber", "+91 9876543210");
        payload.put("emergencyContact", "Anjali Verma - +91 9811223344");
        payload.put("staffId", staffId);
        payload.put("department", "Cardiology");
        payload.put("role", "DOCTOR");
        payload.put("specialization", "Interventional Cardiology");
        payload.put("qualifications", "MBBS, MD");
        payload.put("yearsOfExperience", 9);
        payload.put("licenseNumber", "MCI-" + staffId);
        payload.put("joiningDate", "2026-01-15");
        payload.put("employmentType", "Full-Time");
        payload.put("consultationFee", 500.0);
        payload.put("consultationTimings", "09:00 - 17:00 | Room OPD-101");
        payload.put("officialLoginId", (firstName + "." + lastName + ".doctor@medisphere.com").toLowerCase());
        payload.put("notes", "Days: Monday, Tuesday, Wednesday");
        return payload;
    }

    @Test
    @DisplayName("Receptionist provisions Doctor with aligned frontend payload -> 201 Created")
    void receptionistCanProvisionDoctor() throws Exception {
        Map<String, Object> payload = buildDoctorPayload("DOC-4101", "Rahul", "Verma", "rahul.verma@gmail.com");

        mockMvc.perform(post("/api/receptionist/staff")
                .with(jwt().authorities(new SimpleGrantedAuthority("ROLE_RECEPTIONIST")))
                .contentType(MediaType.APPLICATION_JSON)
                .content(objectMapper.writeValueAsString(payload))
                .accept(MediaType.APPLICATION_JSON))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.success").value(true))
                .andExpect(jsonPath("$.data.staffId").value("DOC-4101"))
                .andExpect(jsonPath("$.data.role").value("DOCTOR"))
                .andExpect(jsonPath("$.data.staffLoginId").value("rahul.verma.doctor@medisphere.com"))
                .andExpect(jsonPath("$.data.email").value("rahul.verma@gmail.com"));

        Staff persisted = staffRepository.findByStaffId("DOC-4101").orElseThrow();
        assertEquals(UserRole.DOCTOR, persisted.getRole());
        assertEquals("rahul.verma.doctor@medisphere.com", persisted.getStaffLoginId());
        assertTrue(doctorRepository.existsByUserId(persisted.getUser().getId()));
    }

    @Test
    @DisplayName("Receptionist provisions Laboratory Staff -> 201 Created")
    void receptionistCanProvisionLabStaff() throws Exception {
        Map<String, Object> payload = new LinkedHashMap<>();
        payload.put("firstName", "Ananya");
        payload.put("lastName", "Rao");
        payload.put("fullName", "Ananya Rao");
        payload.put("dateOfBirth", "1992-07-20");
        payload.put("age", 34);
        payload.put("gender", "Female");
        payload.put("email", "ananya.rao@gmail.com");
        payload.put("phoneNumber", "+91 9822001122");
        payload.put("staffId", "LAB-4102");
        payload.put("department", "Pathology & Laboratory");
        payload.put("role", "LABORATORY_STAFF");
        payload.put("specialization", "Clinical Biochemistry");
        payload.put("qualifications", "B.Sc MLT");
        payload.put("yearsOfExperience", 5);
        payload.put("joiningDate", "2026-02-01");
        payload.put("labResponsibilities", "Hematology | Certs: NABL QA");
        payload.put("workShift", "Morning (08:00 - 16:00)");
        payload.put("officialLoginId", "ananya.rao.laboratory@medisphere.com");

        mockMvc.perform(post("/api/receptionist/staff")
                .with(jwt().authorities(new SimpleGrantedAuthority("ROLE_RECEPTIONIST")))
                .contentType(MediaType.APPLICATION_JSON)
                .content(objectMapper.writeValueAsString(payload))
                .accept(MediaType.APPLICATION_JSON))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.success").value(true))
                .andExpect(jsonPath("$.data.staffId").value("LAB-4102"))
                .andExpect(jsonPath("$.data.role").value("LABORATORY_STAFF"))
                .andExpect(jsonPath("$.data.staffLoginId").value("ananya.rao.laboratory@medisphere.com"));

        Staff persisted = staffRepository.findByStaffId("LAB-4102").orElseThrow();
        assertEquals(UserRole.LABORATORY_STAFF, persisted.getRole());
        assertFalse(doctorRepository.existsByUserId(persisted.getUser().getId()));
    }

    @Test
    @DisplayName("Receptionist provisions Receptionist staff -> 201 Created")
    void receptionistCanProvisionReceptionist() throws Exception {
        Map<String, Object> payload = new LinkedHashMap<>();
        payload.put("firstName", "Meera");
        payload.put("lastName", "Joshi");
        payload.put("fullName", "Meera Joshi");
        payload.put("dateOfBirth", "1994-11-05");
        payload.put("age", 32);
        payload.put("gender", "Female");
        payload.put("email", "meera.joshi@gmail.com");
        payload.put("phoneNumber", "+91 9811122233");
        payload.put("staffId", "REC-4103");
        payload.put("department", "Front Desk Operations");
        payload.put("role", "RECEPTIONIST");
        payload.put("specialization", "Patient Intake & Billing");
        payload.put("joiningDate", "2026-03-01");
        payload.put("workShift", "Morning (07:00 - 15:00)");
        payload.put("officialLoginId", "meera.joshi.receptionist@medisphere.com");
        payload.put("notes", "Desk: Main Lobby Desk A | Languages: English, Hindi");

        mockMvc.perform(post("/api/receptionist/staff")
                .with(jwt().authorities(new SimpleGrantedAuthority("ROLE_RECEPTIONIST")))
                .contentType(MediaType.APPLICATION_JSON)
                .content(objectMapper.writeValueAsString(payload))
                .accept(MediaType.APPLICATION_JSON))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.success").value(true))
                .andExpect(jsonPath("$.data.staffId").value("REC-4103"))
                .andExpect(jsonPath("$.data.role").value("RECEPTIONIST"))
                .andExpect(jsonPath("$.data.staffLoginId").value("meera.joshi.receptionist@medisphere.com"));
    }

    @Test
    @DisplayName("Invalid phone number returns 400 with phoneNumber field details")
    void invalidPhoneNumberReturns400WithFieldDetails() throws Exception {
        Map<String, Object> payload = buildDoctorPayload("DOC-4104", "Vikram", "Sen", "vikram.sen@gmail.com");
        payload.put("phoneNumber", "not-a-phone");

        mockMvc.perform(post("/api/receptionist/staff")
                .with(jwt().authorities(new SimpleGrantedAuthority("ROLE_RECEPTIONIST")))
                .contentType(MediaType.APPLICATION_JSON)
                .content(objectMapper.writeValueAsString(payload))
                .accept(MediaType.APPLICATION_JSON))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.status").value(400))
                .andExpect(jsonPath("$.error").value("Validation Error"))
                .andExpect(jsonPath("$.message").value("Request payload failed validation rules."))
                .andExpect(jsonPath("$.details", hasItem(containsString("phoneNumber:"))));
    }

    @Test
    @DisplayName("Missing required fields returns 400 and lists every failing field in details")
    void missingRequiredFieldsReturnsFieldLevelDetails() throws Exception {
        Map<String, Object> emptyPayload = new LinkedHashMap<>();

        mockMvc.perform(post("/api/receptionist/staff")
                .with(jwt().authorities(new SimpleGrantedAuthority("ROLE_RECEPTIONIST")))
                .contentType(MediaType.APPLICATION_JSON)
                .content(objectMapper.writeValueAsString(emptyPayload))
                .accept(MediaType.APPLICATION_JSON))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.error").value("Validation Error"))
                .andExpect(jsonPath("$.details", hasItem(containsString("email:"))))
                .andExpect(jsonPath("$.details", hasItem(containsString("staffId:"))))
                .andExpect(jsonPath("$.details", hasItem(containsString("department:"))))
                .andExpect(jsonPath("$.details", hasItem(containsString("role:"))))
                .andExpect(jsonPath("$.details", hasItem(containsString("nameProvided:"))));
    }

    @Test
    @DisplayName("Duplicate personal email returns 409 Conflict across provisioned staff")
    void duplicatePersonalEmailReturns409Conflict() throws Exception {
        Map<String, Object> first = buildDoctorPayload("DOC-4105", "Arjun", "Kapoor", "shared.personal@gmail.com");

        mockMvc.perform(post("/api/receptionist/staff")
                .with(jwt().authorities(new SimpleGrantedAuthority("ROLE_RECEPTIONIST")))
                .contentType(MediaType.APPLICATION_JSON)
                .content(objectMapper.writeValueAsString(first)))
                .andExpect(status().isCreated());

        Map<String, Object> second = buildDoctorPayload("DOC-4106", "Karan", "Malhotra", "shared.personal@gmail.com");

        mockMvc.perform(post("/api/receptionist/staff")
                .with(jwt().authorities(new SimpleGrantedAuthority("ROLE_RECEPTIONIST")))
                .contentType(MediaType.APPLICATION_JSON)
                .content(objectMapper.writeValueAsString(second))
                .accept(MediaType.APPLICATION_JSON))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.status").value(409))
                .andExpect(jsonPath("$.message", containsString("already exists")));
    }

    @Test
    @DisplayName("Duplicate generated login ID disambiguates cleanly with 02 suffix")
    void duplicateGeneratedLoginIdDisambiguatesOnSave() throws Exception {
        Map<String, Object> first = buildDoctorPayload("DOC-4107", "Priya", "Nair", "priya.nair1@gmail.com");
        mockMvc.perform(post("/api/receptionist/staff")
                .with(jwt().authorities(new SimpleGrantedAuthority("ROLE_RECEPTIONIST")))
                .contentType(MediaType.APPLICATION_JSON)
                .content(objectMapper.writeValueAsString(first)))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.data.staffLoginId").value("priya.nair.doctor@medisphere.com"));

        // Second doctor shares same name and collides on previewed officialLoginId
        Map<String, Object> second = buildDoctorPayload("DOC-4108", "Priya", "Nair", "priya.nair2@gmail.com");
        mockMvc.perform(post("/api/receptionist/staff")
                .with(jwt().authorities(new SimpleGrantedAuthority("ROLE_RECEPTIONIST")))
                .contentType(MediaType.APPLICATION_JSON)
                .content(objectMapper.writeValueAsString(second))
                .accept(MediaType.APPLICATION_JSON))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.data.staffLoginId").value("priya.nair.doctor02@medisphere.com"));
    }

    @Test
    @DisplayName("Provisioning ADMIN role or calling endpoint as PATIENT is blocked")
    void securityConstraintsPreserved() throws Exception {
        Map<String, Object> adminAttempt = buildDoctorPayload("ADM-4109", "Bad", "Actor", "bad.actor@gmail.com");
        adminAttempt.put("role", "ADMIN");

        mockMvc.perform(post("/api/receptionist/staff")
                .with(jwt().authorities(new SimpleGrantedAuthority("ROLE_RECEPTIONIST")))
                .contentType(MediaType.APPLICATION_JSON)
                .content(objectMapper.writeValueAsString(adminAttempt)))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message", containsString("prohibited")));

        Map<String, Object> validDoc = buildDoctorPayload("DOC-4110", "Patient", "Denied", "denied@gmail.com");
        mockMvc.perform(post("/api/receptionist/staff")
                .with(jwt().authorities(new SimpleGrantedAuthority("ROLE_PATIENT")))
                .contentType(MediaType.APPLICATION_JSON)
                .content(objectMapper.writeValueAsString(validDoc)))
                .andExpect(status().isForbidden());
    }

    @Test
    @DisplayName("Supabase Auth provisioning failure returns conflict and creates zero local User/Staff/Doctor rows")
    void supabaseProvisioningFailureCreatesZeroOrphanedRecords() throws Exception {
        when(supabaseAuthAdminClient.createAndInviteStaffAccount(any(), any(), any(), any(), any(), any()))
                .thenThrow(new IllegalStateException("Supabase Auth Admin API is not configured."));

        Map<String, Object> payload = buildDoctorPayload("DOC-4111", "Sonia", "Kapoor", "sonia.kapoor@gmail.com");

        mockMvc.perform(post("/api/receptionist/staff")
                .with(jwt().authorities(new SimpleGrantedAuthority("ROLE_RECEPTIONIST")))
                .contentType(MediaType.APPLICATION_JSON)
                .content(objectMapper.writeValueAsString(payload)))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.message", containsString("Supabase Auth")));

        assertEquals(0, userRepository.count());
        assertEquals(0, staffRepository.count());
        assertEquals(0, doctorRepository.count());
    }
}

