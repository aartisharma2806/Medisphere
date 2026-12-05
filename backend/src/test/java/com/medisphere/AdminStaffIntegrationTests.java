package com.medisphere;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.medisphere.dto.CreateStaffRequestDto;
import com.medisphere.dto.StaffResponseDto;
import com.medisphere.dto.UpdateStaffStatusDto;
import com.medisphere.entity.Staff;
import com.medisphere.entity.StaffInvitationStatus;
import com.medisphere.entity.User;
import com.medisphere.entity.UserRole;
import com.medisphere.service.StaffService;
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

import java.time.OffsetDateTime;
import java.util.List;
import java.util.UUID;

import static org.hamcrest.Matchers.containsString;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.when;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.jwt;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

/**
 * Integration tests verifying:
 * 1. Admin staff endpoints RBAC and Spring Security rules.
 * 2. Unauthenticated 401 rejection.
 * 3. Patient role 403 Forbidden rejection.
 * 4. Doctor role 403 Forbidden rejection on Admin endpoints.
 * 5. Admin request validation and status response.
 */
@SpringBootTest
@AutoConfigureMockMvc
@TestPropertySource(properties = {
    "spring.datasource.url=jdbc:postgresql://localhost:5432/testdb",
    "spring.datasource.username=postgres",
    "spring.datasource.password=test",
    "spring.jpa.database-platform=org.hibernate.dialect.PostgreSQLDialect",
    "spring.jpa.hibernate.ddl-auto=none",
    "spring.jpa.properties.hibernate.boot.allow_jdbc_metadata_access=false",
    "spring.datasource.hikari.connection-timeout=1000",
    "spring.datasource.hikari.initialization-fail-timeout=-1",
    "supabase.project.url=https://placeholder.supabase.co",
    "supabase.jwt.secret=mocksecretmocksecretmocksecretmocksecret32bytes",
    "spring.security.oauth2.resourceserver.jwt.jwk-set-uri=https://placeholder.supabase.co/auth/v1/.well-known/jwks.json"
})
class AdminStaffIntegrationTests {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @MockBean
    private StaffService staffService;

    @Test
    @DisplayName("Unauthenticated request to GET /api/admin/staff returns 401 Unauthorized")
    void unauthenticatedCannotListStaff() throws Exception {
        mockMvc.perform(get("/api/admin/staff")
                .accept(MediaType.APPLICATION_JSON))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.error").value("UNAUTHORIZED"))
                .andExpect(jsonPath("$.status").value(401));
    }

    @Test
    @DisplayName("Patient role cannot access /api/admin/staff and receives 403 Forbidden")
    void patientCannotAccessStaffEndpoints() throws Exception {
        mockMvc.perform(get("/api/admin/staff")
                .with(jwt().authorities(new SimpleGrantedAuthority("ROLE_PATIENT")))
                .accept(MediaType.APPLICATION_JSON))
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.error").value("FORBIDDEN"))
                .andExpect(jsonPath("$.status").value(403));
    }

    @Test
    @DisplayName("Doctor role cannot access /api/admin/staff and receives 403 Forbidden")
    void doctorCannotAccessStaffEndpoints() throws Exception {
        mockMvc.perform(get("/api/admin/staff")
                .with(jwt().authorities(new SimpleGrantedAuthority("ROLE_DOCTOR")))
                .accept(MediaType.APPLICATION_JSON))
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.error").value("FORBIDDEN"))
                .andExpect(jsonPath("$.status").value(403));
    }

    @Test
    @DisplayName("Admin can list staff members with 200 OK")
    void adminCanListStaff() throws Exception {
        StaffResponseDto dummyStaff = new StaffResponseDto();
        dummyStaff.setId(UUID.randomUUID());
        dummyStaff.setStaffId("DOC-1001");
        dummyStaff.setFullName("Dr. Gregory House");
        dummyStaff.setEmail("dr.house@medisphere.org");
        dummyStaff.setRole(UserRole.DOCTOR);
        dummyStaff.setDepartment("Diagnostic Medicine");
        dummyStaff.setIsActive(true);
        dummyStaff.setInvitationStatus(StaffInvitationStatus.ACTIVE);

        when(staffService.getStaffList(any(), any(), any(), any())).thenReturn(List.of(dummyStaff));

        mockMvc.perform(get("/api/admin/staff")
                .with(jwt().authorities(new SimpleGrantedAuthority("ROLE_ADMIN")))
                .accept(MediaType.APPLICATION_JSON))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.success").value(true))
                .andExpect(jsonPath("$.data[0].staffId").value("DOC-1001"))
                .andExpect(jsonPath("$.data[0].role").value("DOCTOR"));
    }

    @Test
    @DisplayName("Admin can provision a Doctor and receive 201 Created")
    void adminCanProvisionDoctor() throws Exception {
        CreateStaffRequestDto request = new CreateStaffRequestDto(
                "Dr. John Watson",
                "dr.watson@medisphere.org",
                "+1-555-0199",
                "DOC-1002",
                "General Medicine",
                "DOCTOR"
        );

        StaffResponseDto responseDto = new StaffResponseDto();
        responseDto.setId(UUID.randomUUID());
        responseDto.setStaffId("DOC-1002");
        responseDto.setFullName("Dr. John Watson");
        responseDto.setEmail("dr.watson@medisphere.org");
        responseDto.setRole(UserRole.DOCTOR);
        responseDto.setDepartment("General Medicine");
        responseDto.setIsActive(true);
        responseDto.setInvitationStatus(StaffInvitationStatus.INVITED);

        when(staffService.provisionStaff(any(CreateStaffRequestDto.class))).thenReturn(responseDto);

        mockMvc.perform(post("/api/admin/staff")
                .with(jwt().authorities(new SimpleGrantedAuthority("ROLE_ADMIN")))
                .contentType(MediaType.APPLICATION_JSON)
                .content(objectMapper.writeValueAsString(request))
                .accept(MediaType.APPLICATION_JSON))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.success").value(true))
                .andExpect(jsonPath("$.data.staffId").value("DOC-1002"))
                .andExpect(jsonPath("$.data.role").value("DOCTOR"))
                .andExpect(jsonPath("$.data.department").value("General Medicine"));
    }

    @Test
    @DisplayName("Invalid payload with missing required fields returns 400 Bad Request")
    void invalidPayloadReturns400() throws Exception {
        CreateStaffRequestDto request = new CreateStaffRequestDto();
        request.setFullName(""); // Blank name
        request.setEmail("not-an-email"); // Invalid email
        request.setStaffId(""); // Blank staff ID
        request.setDepartment(""); // Blank department
        request.setRole(""); // Blank role

        mockMvc.perform(post("/api/admin/staff")
                .with(jwt().authorities(new SimpleGrantedAuthority("ROLE_ADMIN")))
                .contentType(MediaType.APPLICATION_JSON)
                .content(objectMapper.writeValueAsString(request))
                .accept(MediaType.APPLICATION_JSON))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.status").value(400))
                .andExpect(jsonPath("$.error").value("Validation Error"));
    }

    @Test
    @DisplayName("Admin can deactivate staff account with 200 OK")
    void adminCanDeactivateStaff() throws Exception {
        UUID staffId = UUID.randomUUID();
        StaffResponseDto responseDto = new StaffResponseDto();
        responseDto.setId(staffId);
        responseDto.setStaffId("LAB-1001");
        responseDto.setIsActive(false);

        when(staffService.updateStaffStatus(eq(staffId), eq(false))).thenReturn(responseDto);

        mockMvc.perform(patch("/api/admin/staff/" + staffId + "/status")
                .with(jwt().authorities(new SimpleGrantedAuthority("ROLE_ADMIN")))
                .contentType(MediaType.APPLICATION_JSON)
                .content(objectMapper.writeValueAsString(new UpdateStaffStatusDto(false)))
                .accept(MediaType.APPLICATION_JSON))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.isActive").value(false));
    }

    @Test
    @DisplayName("Admin can resend invitation with 200 OK")
    void adminCanResendInvitation() throws Exception {
        UUID staffId = UUID.randomUUID();
        StaffResponseDto responseDto = new StaffResponseDto();
        responseDto.setId(staffId);
        responseDto.setStaffId("REC-1001");
        responseDto.setInvitationStatus(StaffInvitationStatus.INVITED);

        when(staffService.resendInvitation(eq(staffId))).thenReturn(responseDto);

        mockMvc.perform(post("/api/admin/staff/" + staffId + "/resend-invitation")
                .with(jwt().authorities(new SimpleGrantedAuthority("ROLE_ADMIN")))
                .accept(MediaType.APPLICATION_JSON))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.invitationStatus").value("INVITED"));
    }
}
