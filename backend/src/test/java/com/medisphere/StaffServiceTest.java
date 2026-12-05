package com.medisphere;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.medisphere.dto.CreateStaffRequestDto;
import com.medisphere.dto.StaffResponseDto;
import com.medisphere.entity.Staff;
import com.medisphere.entity.StaffInvitationStatus;
import com.medisphere.entity.User;
import com.medisphere.entity.UserRole;
import com.medisphere.repository.DoctorRepository;
import com.medisphere.repository.StaffRepository;
import com.medisphere.repository.UserRepository;
import com.medisphere.service.StaffService;
import com.medisphere.service.SupabaseAuthAdminClient;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

/**
 * Unit tests verifying StaffService business logic:
 * 1. Role validation (Admin role strictly prohibited).
 * 2. Duplicate staff ID rejection.
 * 3. Duplicate email rejection.
 * 4. Proper staff and user persistence.
 * 5. Deactivation and reactivation logic.
 */
@ExtendWith(MockitoExtension.class)
class StaffServiceTest {

    @Mock
    private StaffRepository staffRepository;

    @Mock
    private UserRepository userRepository;

    @Mock
    private DoctorRepository doctorRepository;

    @Mock
    private SupabaseAuthAdminClient supabaseAuthAdminClient;

    private StaffService staffService;

    @BeforeEach
    void setUp() {
        lenient().when(supabaseAuthAdminClient.createAndInviteStaffAccount(any(), any(), any(), any(), any(), any()))
                .thenAnswer(inv -> new SupabaseAuthAdminClient.SupabaseInviteResult(
                        UUID.randomUUID(),
                        "https://supabase.example.com/invite/" + inv.getArgument(0)
                ));
        lenient().when(supabaseAuthAdminClient.deleteAuthUser(any())).thenReturn(true);
        lenient().when(staffRepository.save(any(Staff.class))).thenAnswer(inv -> inv.getArgument(0));
        staffService = new StaffService(staffRepository, userRepository, doctorRepository, new ObjectMapper(), supabaseAuthAdminClient);
    }

    @Test
    @DisplayName("Provisioning with ADMIN role throws IllegalArgumentException")
    void cannotProvisionAdminRole() {
        CreateStaffRequestDto dto = new CreateStaffRequestDto(
                "Jane Doe",
                "admin@hospital.org",
                "+1234567890",
                "ADM-1001",
                "Executive",
                "ADMIN"
        );

        IllegalArgumentException ex = assertThrows(IllegalArgumentException.class, () -> staffService.provisionStaff(dto));
        assertTrue(ex.getMessage().contains("Creating administrator accounts via staff provisioning is prohibited"));
    }

    @Test
    @DisplayName("Provisioning with PATIENT role throws IllegalArgumentException")
    void cannotProvisionPatientRoleAsStaff() {
        CreateStaffRequestDto dto = new CreateStaffRequestDto(
                "Jane Doe",
                "patient@hospital.org",
                "+1234567890",
                "PAT-1001",
                "Outpatient",
                "PATIENT"
        );

        IllegalArgumentException ex = assertThrows(IllegalArgumentException.class, () -> staffService.provisionStaff(dto));
        assertTrue(ex.getMessage().contains("Permitted staff roles are: DOCTOR, RECEPTIONIST, LABORATORY_STAFF"));
    }

    @Test
    @DisplayName("Duplicate Staff ID throws IllegalArgumentException")
    void duplicateStaffIdThrowsException() {
        when(staffRepository.existsByStaffId("DOC-1001")).thenReturn(true);

        CreateStaffRequestDto dto = new CreateStaffRequestDto(
                "Dr. John Doe",
                "dr.john@hospital.org",
                "+1234567890",
                "DOC-1001",
                "Cardiology",
                "DOCTOR"
        );

        IllegalArgumentException ex = assertThrows(IllegalArgumentException.class, () -> staffService.provisionStaff(dto));
        assertTrue(ex.getMessage().contains("already assigned to another staff member"));
    }

    @Test
    @DisplayName("Duplicate email throws IllegalStateException")
    void duplicateEmailThrowsException() {
        when(staffRepository.existsByStaffId("REC-1001")).thenReturn(false);
        when(userRepository.findByEmail("clerk@hospital.org")).thenReturn(Optional.of(new User()));

        CreateStaffRequestDto dto = new CreateStaffRequestDto(
                "Clerk Kent",
                "clerk@hospital.org",
                "+1234567890",
                "REC-1001",
                "Reception",
                "RECEPTIONIST"
        );

        IllegalStateException ex = assertThrows(IllegalStateException.class, () -> staffService.provisionStaff(dto));
        assertTrue(ex.getMessage().contains("already exists"));
    }

    @Test
    @DisplayName("Successful Doctor provisioning saves User, Staff, and Doctor record")
    void successfulDoctorProvisioning() {
        when(staffRepository.existsByStaffId("DOC-1001")).thenReturn(false);
        when(userRepository.findByEmail("dr.smith@hospital.org")).thenReturn(Optional.empty());
        when(doctorRepository.existsByLicenseNumber("DOC-1001")).thenReturn(false);

        when(userRepository.saveAndFlush(any(User.class))).thenAnswer(invocation -> invocation.getArgument(0));
        when(staffRepository.saveAndFlush(any(Staff.class))).thenAnswer(invocation -> {
            Staff s = invocation.getArgument(0);
            s.setId(UUID.randomUUID());
            return s;
        });

        CreateStaffRequestDto dto = new CreateStaffRequestDto(
                "Dr. Stephen Strange",
                "dr.smith@hospital.org",
                "+1234567890",
                "DOC-1001",
                "Neurology",
                "DOCTOR"
        );

        StaffResponseDto response = staffService.provisionStaff(dto);

        assertNotNull(response);
        assertEquals("DOC-1001", response.getStaffId());
        assertEquals(UserRole.DOCTOR, response.getRole());
        assertEquals("Neurology", response.getDepartment());
        assertEquals("dr.smith@hospital.org", response.getEmail());
        assertTrue(response.getIsActive());

        verify(doctorRepository, times(1)).saveAndFlush(any());
    }

    @Test
    @DisplayName("Deactivating staff updates both Staff and User isActive flag to false")
    void deactivatingStaffUpdatesStatus() {
        UUID staffId = UUID.randomUUID();
        User user = new User(UUID.randomUUID(), "staff@hospital.org", UserRole.RECEPTIONIST, "Jane", "Doe");
        user.setIsActive(true);

        Staff staff = new Staff(user, "REC-1001", "Reception", UserRole.RECEPTIONIST);
        staff.setId(staffId);
        staff.setIsActive(true);

        when(staffRepository.findById(staffId)).thenReturn(Optional.of(staff));
        when(staffRepository.save(any(Staff.class))).thenAnswer(inv -> inv.getArgument(0));

        StaffResponseDto response = staffService.updateStaffStatus(staffId, false);

        assertFalse(response.getIsActive());
        assertFalse(user.getIsActive());
        verify(userRepository, times(1)).save(user);
    }

    @Test
    @DisplayName("Staff Login ID format matches firstname.lastname.role@medisphere.com")
    void generatesStandardizedStaffLoginId() {
        String doctorLoginId = staffService.generateStaffLoginId("Aarti", "Sharma", UserRole.DOCTOR);
        assertEquals("aarti.sharma.doctor@medisphere.com", doctorLoginId);

        String recLoginId = staffService.generateStaffLoginId("John", "Doe", UserRole.RECEPTIONIST);
        assertEquals("john.doe.receptionist@medisphere.com", recLoginId);

        String labLoginId = staffService.generateStaffLoginId("Jane", "Smith", UserRole.LABORATORY_STAFF);
        assertEquals("jane.smith.laboratory@medisphere.com", labLoginId);
    }

    @Test
    @DisplayName("Resolving active staff identity returns registered email and role")
    void resolveActiveStaffIdentitySucceeds() {
        User user = new User(UUID.randomUUID(), "aarti@hospital.org", UserRole.DOCTOR, "Aarti", "Sharma");
        user.setIsActive(true);

        Staff staff = new Staff(user, "DOC-1001", "Cardiology", UserRole.DOCTOR);
        staff.setStaffLoginId("aarti.medisphere.doctor");
        staff.setIsActive(true);

        when(staffRepository.findByStaffLoginIdIgnoreCase("aarti.medisphere.doctor")).thenReturn(Optional.of(staff));

        var identity = staffService.resolveStaffIdentity("aarti.medisphere.doctor");

        assertNotNull(identity);
        assertEquals("aarti@hospital.org", identity.getEmail());
        assertEquals("aarti.medisphere.doctor", identity.getStaffLoginId());
        assertEquals("DOC-1001", identity.getStaffId());
        assertEquals(UserRole.DOCTOR, identity.getRole());
        assertTrue(identity.getIsActive());
    }

    @Test
    @DisplayName("Resolving deactivated staff identity throws IllegalStateException")
    void resolveDeactivatedStaffThrowsException() {
        User user = new User(UUID.randomUUID(), "inactive@hospital.org", UserRole.DOCTOR, "Inactive", "Staff");
        user.setIsActive(false);

        Staff staff = new Staff(user, "DOC-9999", "Pediatrics", UserRole.DOCTOR);
        staff.setStaffLoginId("inactive.medisphere.doctor");
        staff.setIsActive(false);

        when(staffRepository.findByStaffLoginIdIgnoreCase("inactive.medisphere.doctor")).thenReturn(Optional.of(staff));

        IllegalStateException ex = assertThrows(IllegalStateException.class,
                () -> staffService.resolveStaffIdentity("inactive.medisphere.doctor"));
        assertTrue(ex.getMessage().contains("deactivated"));
    }

    @Test
    @DisplayName("Successful Laboratory Staff provisioning persists lab metadata and login ID")
    void successfulLabStaffProvisioning() {
        when(staffRepository.existsByStaffId("LAB-2001")).thenReturn(false);
        when(userRepository.findByEmail("ananya.rao@gmail.com")).thenReturn(Optional.empty());
        when(userRepository.saveAndFlush(any(User.class))).thenAnswer(invocation -> invocation.getArgument(0));
        when(staffRepository.saveAndFlush(any(Staff.class))).thenAnswer(invocation -> {
            Staff s = invocation.getArgument(0);
            s.setId(UUID.randomUUID());
            return s;
        });

        CreateStaffRequestDto dto = new CreateStaffRequestDto();
        dto.setFirstName("Ananya");
        dto.setLastName("Rao");
        dto.setFullName("Ananya Rao");
        dto.setEmail("ananya.rao@gmail.com");
        dto.setPhoneNumber("+91 9876543210");
        dto.setStaffId("LAB-2001");
        dto.setDepartment("Pathology & Laboratory");
        dto.setRole("LABORATORY_STAFF");
        dto.setSpecialization("Clinical Biochemistry");
        dto.setLabResponsibilities("Hematology | Certs: NABL QA");
        dto.setWorkShift("Morning (08:00 - 16:00)");

        StaffResponseDto response = staffService.provisionStaff(dto);

        assertNotNull(response);
        assertEquals("LAB-2001", response.getStaffId());
        assertEquals(UserRole.LABORATORY_STAFF, response.getRole());
        assertEquals("ananya.rao.laboratory@medisphere.com", response.getStaffLoginId());
        assertTrue(response.getNotes().contains("Personal Email: ananya.rao@gmail.com"));
        assertTrue(response.getNotes().contains("Lab Section: Hematology"));
        verify(doctorRepository, never()).save(any());
    }

    @Test
    @DisplayName("Successful Receptionist provisioning persists shift and notes")
    void successfulReceptionistProvisioning() {
        when(staffRepository.existsByStaffId("REC-3001")).thenReturn(false);
        when(userRepository.findByEmail("meera.joshi@gmail.com")).thenReturn(Optional.empty());
        when(userRepository.saveAndFlush(any(User.class))).thenAnswer(invocation -> invocation.getArgument(0));
        when(staffRepository.saveAndFlush(any(Staff.class))).thenAnswer(invocation -> {
            Staff s = invocation.getArgument(0);
            s.setId(UUID.randomUUID());
            return s;
        });

        CreateStaffRequestDto dto = new CreateStaffRequestDto();
        dto.setFirstName("Meera");
        dto.setLastName("Joshi");
        dto.setEmail("meera.joshi@gmail.com");
        dto.setPhoneNumber("+91 9811122233");
        dto.setStaffId("REC-3001");
        dto.setDepartment("Front Desk Operations");
        dto.setRole("RECEPTIONIST");
        dto.setWorkShift("Morning (07:00 - 15:00)");
        dto.setNotes("Desk: Main Lobby Desk A | Languages: English, Hindi");

        StaffResponseDto response = staffService.provisionStaff(dto);

        assertNotNull(response);
        assertEquals("REC-3001", response.getStaffId());
        assertEquals(UserRole.RECEPTIONIST, response.getRole());
        assertEquals("meera.joshi.receptionist@medisphere.com", response.getStaffLoginId());
        assertTrue(response.getNotes().contains("Shift: Morning (07:00 - 15:00)"));
        verify(doctorRepository, never()).save(any());
    }

    @Test
    @DisplayName("Duplicate personal email stored in existing staff notes throws IllegalStateException")
    void duplicatePersonalEmailInStaffNotesThrowsException() {
        User existingUser = new User(UUID.randomUUID(), "rahul.verma.doctor@medisphere.com", UserRole.DOCTOR, "Rahul", "Verma");
        Staff existingStaff = new Staff(existingUser, "DOC-1009", "Cardiology", UserRole.DOCTOR);
        existingStaff.setNotes("Personal Email: rahul.verma@gmail.com | Specialization: Cardiology");

        when(staffRepository.existsByStaffId("DOC-1010")).thenReturn(false);
        when(userRepository.findByEmail("rahul.verma@gmail.com")).thenReturn(Optional.empty());
        when(staffRepository.findByPersonalEmailInNotes("rahul.verma@gmail.com")).thenReturn(List.of(existingStaff));

        CreateStaffRequestDto dto = new CreateStaffRequestDto(
                "Rahul Two",
                "rahul.verma@gmail.com",
                "+91 9876543210",
                "DOC-1010",
                "Neurology",
                "DOCTOR"
        );

        IllegalStateException ex = assertThrows(IllegalStateException.class, () -> staffService.provisionStaff(dto));
        assertTrue(ex.getMessage().contains("already exists"));
    }

    @Test
    @DisplayName("Duplicate generated login ID appends incremental 02/03 suffix")
    void duplicateGeneratedLoginIdDisambiguatesAutomatically() {
        when(staffRepository.existsByStaffLoginId("rahul.verma.doctor@medisphere.com")).thenReturn(true);
        when(staffRepository.existsByStaffLoginId("rahul.verma.doctor02@medisphere.com")).thenReturn(false);
        when(userRepository.existsByEmail(any())).thenReturn(false);

        String generated = staffService.generateStaffLoginId("Rahul", "Verma", UserRole.DOCTOR);
        assertEquals("rahul.verma.doctor02@medisphere.com", generated);

        when(staffRepository.existsByStaffId("DOC-1020")).thenReturn(false);
        when(userRepository.findByEmail("rahul2@gmail.com")).thenReturn(Optional.empty());
        when(userRepository.saveAndFlush(any(User.class))).thenAnswer(invocation -> invocation.getArgument(0));
        when(staffRepository.saveAndFlush(any(Staff.class))).thenAnswer(invocation -> {
            Staff s = invocation.getArgument(0);
            s.setId(UUID.randomUUID());
            return s;
        });

        CreateStaffRequestDto dto = new CreateStaffRequestDto(
                "Rahul Verma",
                "rahul2@gmail.com",
                "+91 9876500001",
                "DOC-1020",
                "Cardiology",
                "DOCTOR"
        );
        dto.setFirstName("Rahul");
        dto.setLastName("Verma");
        dto.setOfficialLoginId("rahul.verma.doctor@medisphere.com");

        StaffResponseDto response = staffService.provisionStaff(dto);
        assertEquals("rahul.verma.doctor02@medisphere.com", response.getStaffLoginId());
    }

    @Test
    @DisplayName("Underage date of birth is rejected with IllegalArgumentException")
    void underageDateOfBirthRejected() {
        CreateStaffRequestDto dto = new CreateStaffRequestDto(
                "Young Applicant",
                "young@gmail.com",
                "+91 9876543210",
                "REC-1099",
                "Front Desk Operations",
                "RECEPTIONIST"
        );
        dto.setDateOfBirth("2015-01-01");

        IllegalArgumentException ex = assertThrows(IllegalArgumentException.class, () -> staffService.provisionStaff(dto));
        assertTrue(ex.getMessage().contains("18 years old"));
    }

    @Test
    @DisplayName("Oversized structured notes are safely truncated within 500 characters")
    void longNotesTruncatedSafely() {
        when(staffRepository.existsByStaffId("REC-3099")).thenReturn(false);
        when(userRepository.findByEmail("longnotes@gmail.com")).thenReturn(Optional.empty());
        when(userRepository.saveAndFlush(any(User.class))).thenAnswer(invocation -> invocation.getArgument(0));
        when(staffRepository.saveAndFlush(any(Staff.class))).thenAnswer(invocation -> {
            Staff s = invocation.getArgument(0);
            s.setId(UUID.randomUUID());
            return s;
        });

        CreateStaffRequestDto dto = new CreateStaffRequestDto(
                "Test Staff",
                "longnotes@gmail.com",
                "+91 9876543210",
                "REC-3099",
                "Front Desk Operations",
                "RECEPTIONIST"
        );
        dto.setSpecialization("A".repeat(110));
        dto.setLicenseNumber("LIC-" + "9".repeat(40));
        dto.setWorkShift("W".repeat(110));
        dto.setNotes("N".repeat(450));

        ArgumentCaptor<Staff> staffCaptor = ArgumentCaptor.forClass(Staff.class);
        staffService.provisionStaff(dto);
        verify(staffRepository).saveAndFlush(staffCaptor.capture());

        assertTrue(staffCaptor.getValue().getNotes().length() <= 500);
    }

    @Test
    @DisplayName("Failed or unconfigured Supabase Auth provisioning never persists local User/Staff/Doctor")
    void supabaseFailurePreventsLocalStaffPersistence() {
        when(staffRepository.existsByStaffId("DOC-9001")).thenReturn(false);
        when(userRepository.findByEmail("fails@hospital.org")).thenReturn(Optional.empty());
        when(supabaseAuthAdminClient.createAndInviteStaffAccount(any(), any(), any(), any(), any(), any()))
                .thenThrow(new IllegalStateException("Supabase Auth Admin API is not configured."));

        CreateStaffRequestDto dto = new CreateStaffRequestDto(
                "Dr. Failure Case",
                "fails@hospital.org",
                "+1234567890",
                "DOC-9001",
                "Cardiology",
                "DOCTOR"
        );

        IllegalStateException ex = assertThrows(IllegalStateException.class, () -> staffService.provisionStaff(dto));
        assertTrue(ex.getMessage().contains("Supabase Auth"));
        verify(userRepository, never()).saveAndFlush(any());
        verify(staffRepository, never()).saveAndFlush(any());
        verify(doctorRepository, never()).saveAndFlush(any());
    }

    @Test
    @DisplayName("Doctor record persistence failure rolls back and deletes newly created Supabase Auth user")
    void doctorPersistenceFailureDeletesOrphanedSupabaseAuthUser() {
        UUID supabaseUserId = UUID.randomUUID();
        when(staffRepository.existsByStaffId("DOC-9002")).thenReturn(false);
        when(userRepository.findByEmail("doc.fail@hospital.org")).thenReturn(Optional.empty());
        when(supabaseAuthAdminClient.createAndInviteStaffAccount(any(), any(), any(), any(), any(), any()))
                .thenReturn(new SupabaseAuthAdminClient.SupabaseInviteResult(supabaseUserId, "https://supabase.example.com/invite"));
        when(userRepository.saveAndFlush(any(User.class))).thenAnswer(inv -> inv.getArgument(0));
        when(staffRepository.saveAndFlush(any(Staff.class))).thenAnswer(inv -> {
            Staff s = inv.getArgument(0);
            s.setId(UUID.randomUUID());
            return s;
        });
        when(doctorRepository.saveAndFlush(any())).thenThrow(new RuntimeException("Constraint failure on doctor license"));

        CreateStaffRequestDto dto = new CreateStaffRequestDto(
                "Dr. Rollback Case",
                "doc.fail@hospital.org",
                "+1234567890",
                "DOC-9002",
                "Surgery",
                "DOCTOR"
        );

        assertThrows(RuntimeException.class, () -> staffService.provisionStaff(dto));
        verify(supabaseAuthAdminClient, times(1)).deleteAuthUser(supabaseUserId);
    }

    @Test
    @DisplayName("Failed Supabase Auth rollback records AUTH_CLEANUP_FAILED audit log and surfaces explicit cleanup error")
    void doctorPersistenceFailureWhenAuthCleanupFailsRecordsAuditAndSurfacesError() {
        UUID supabaseUserId = UUID.randomUUID();
        when(staffRepository.existsByStaffId("DOC-9003")).thenReturn(false);
        when(userRepository.findByEmail("doc.orphan@hospital.org")).thenReturn(Optional.empty());
        when(supabaseAuthAdminClient.createAndInviteStaffAccount(any(), any(), any(), any(), any(), any()))
                .thenReturn(new SupabaseAuthAdminClient.SupabaseInviteResult(supabaseUserId, "https://supabase.example.com/invite"));
        when(supabaseAuthAdminClient.deleteAuthUser(supabaseUserId)).thenReturn(false);
        when(userRepository.saveAndFlush(any(User.class))).thenAnswer(inv -> inv.getArgument(0));
        when(staffRepository.saveAndFlush(any(Staff.class))).thenAnswer(inv -> {
            Staff s = inv.getArgument(0);
            s.setId(UUID.randomUUID());
            return s;
        });
        when(doctorRepository.saveAndFlush(any())).thenThrow(new RuntimeException("Constraint failure on doctor license"));

        CreateStaffRequestDto dto = new CreateStaffRequestDto(
                "Dr. Orphan Case",
                "doc.orphan@hospital.org",
                "+1234567890",
                "DOC-9003",
                "Surgery",
                "DOCTOR"
        );

        IllegalStateException ex = assertThrows(IllegalStateException.class, () -> staffService.provisionStaff(dto));
        assertTrue(ex.getMessage().contains("orphaned Supabase Auth user"));
        assertTrue(ex.getMessage().contains("Manual cleanup required"));
        verify(supabaseAuthAdminClient, times(1)).deleteAuthUser(supabaseUserId);
        assertTrue(staffService.getAuditLogs().stream()
                .anyMatch(log -> "AUTH_CLEANUP_FAILED".equals(log.getAction()) && "DOC-9003".equals(log.getStaffId())));
    }
}
