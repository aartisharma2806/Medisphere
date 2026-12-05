package com.medisphere;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.medisphere.entity.*;
import com.medisphere.repository.*;
import com.medisphere.service.WalkInLinkingRateLimiter;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.test.context.TestPropertySource;
import org.springframework.test.web.servlet.MockMvc;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.OffsetDateTime;
import java.time.ZoneOffset;
import java.util.LinkedHashMap;
import java.util.Map;
import java.util.UUID;

import static org.hamcrest.Matchers.*;
import static org.junit.jupiter.api.Assertions.*;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.jwt;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

/**
 * Integration tests verifying Phase A Final Remediation without class-level @Transactional masking.
 * Covers doctor clinical authorization, zero-appointment & ADMIN doctor isolation, pure read-only
 * endpoints, lab queue/profile/state-machine workflows, staff role transitions, and scheduling/auth fixes.
 */
@SpringBootTest
@AutoConfigureMockMvc
@TestPropertySource(properties = {
        "spring.datasource.url=jdbc:h2:mem:medisphere_phase_a_final_remed;DB_CLOSE_DELAY=-1;MODE=PostgreSQL",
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
class PhaseAFinalRemediationTests {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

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

    @Autowired
    private WalkInLinkingRateLimiter walkInLinkingRateLimiter;

    @BeforeEach
    @AfterEach
    void cleanDb() {
        walkInLinkingRateLimiter.clearAll();
        labReportRepository.deleteAll();
        prescriptionRepository.deleteAll();
        consultationRepository.deleteAll();
        appointmentRepository.deleteAll();
        patientRepository.deleteAll();
        doctorRepository.deleteAll();
        staffRepository.deleteAll();
        userRepository.deleteAll();
    }

    private Doctor createDoctor(String email, String first, String last, String staffId, String license) {
        User u = new User(UUID.randomUUID(), email, UserRole.DOCTOR, first, last);
        u.setIsActive(true);
        u = userRepository.saveAndFlush(u);

        Staff s = new Staff(u, staffId, "Cardiology", UserRole.DOCTOR);
        s.setIsActive(true);
        staffRepository.saveAndFlush(s);

        Doctor d = new Doctor();
        d.setUser(u);
        d.setLicenseNumber(license);
        d.setSpecialization("Cardiology");
        d.setQualification("MD");
        d.setConsultationFee(BigDecimal.valueOf(300));
        d.setIsAvailable(true);
        return doctorRepository.saveAndFlush(d);
    }

    private Patient createPatient(String code, String first, String last, String phone, LocalDate dob, String email) {
        Patient p = new Patient();
        p.setUser(null);
        p.setPatientCode(code);
        p.setFirstName(first);
        p.setLastName(last);
        p.setPhoneNumber(phone);
        p.setContactEmail(email);
        p.setDateOfBirth(dob);
        p.setGender("Female");
        return patientRepository.saveAndFlush(p);
    }

    @Test
    @DisplayName("Priority 1: Doctor cannot save consultations or prescriptions for unassigned patients or cross-patient/doctor records")
    void doctorClinicalAuthorizationAndValidationEnforced() throws Exception {
        Doctor docA = createDoctor("doc.a.auth@medisphere.com", "Alice", "Heart", "DOC-A1", "LIC-A1");
        Doctor docB = createDoctor("doc.b.auth@medisphere.com", "Bob", "Other", "DOC-B1", "LIC-B1");

        Patient patientA = createPatient("PAT-AUTH-A", "Mira", "Sen", "+91 9811100001", LocalDate.of(1992, 4, 12), "mira@gmail.com");
        Patient patientB = createPatient("PAT-AUTH-B", "Rohan", "Das", "+91 9811100002", LocalDate.of(1990, 6, 18), "rohan@gmail.com");

        LocalDate tomorrow = LocalDate.now(ZoneOffset.UTC).plusDays(1);
        Appointment apptA = new Appointment();
        apptA.setAppointmentNumber("APT-AUTH-1");
        apptA.setPatient(patientA);
        apptA.setDoctor(docA);
        apptA.setScheduledStartTime(tomorrow.atTime(10, 0).atOffset(ZoneOffset.UTC));
        apptA.setScheduledEndTime(tomorrow.atTime(10, 30).atOffset(ZoneOffset.UTC));
        apptA.setStatus("SCHEDULED");
        apptA = appointmentRepository.saveAndFlush(apptA);

        Consultation consA = new Consultation();
        consA.setAppointment(apptA);
        consA.setPatient(patientA);
        consA.setDoctor(docA);
        consA.setChiefComplaint("Chest pain");
        consA.setDiagnosis("Stable angina");
        consA.setStatus("COMPLETED");
        consA = consultationRepository.saveAndFlush(consA);

        // Establish DocA relationship with patientB as well so cross-patient test specifically tests patient mismatch
        Appointment apptA2 = new Appointment();
        apptA2.setAppointmentNumber("APT-AUTH-2");
        apptA2.setPatient(patientB);
        apptA2.setDoctor(docA);
        apptA2.setScheduledStartTime(tomorrow.atTime(11, 0).atOffset(ZoneOffset.UTC));
        apptA2.setScheduledEndTime(tomorrow.atTime(11, 30).atOffset(ZoneOffset.UTC));
        apptA2.setStatus("SCHEDULED");
        appointmentRepository.saveAndFlush(apptA2);

        var docAJwt = jwt().jwt(j -> j.subject(docA.getUser().getId().toString()))
                .authorities(new SimpleGrantedAuthority("ROLE_DOCTOR"));
        var docBJwt = jwt().jwt(j -> j.subject(docB.getUser().getId().toString()))
                .authorities(new SimpleGrantedAuthority("ROLE_DOCTOR"));

        // 1. Unauthorized DocB saving consultation for unassigned PatientA -> 403 Forbidden
        mockMvc.perform(post("/api/doctor/consultations")
                .with(docBJwt)
                .contentType(MediaType.APPLICATION_JSON)
                .content(objectMapper.writeValueAsString(Map.of(
                        "patientId", patientA.getId().toString(),
                        "diagnosis", "Unauthorized diagnosis"))))
                .andExpect(status().isForbidden());

        // 2. Unauthorized DocB saving consultation attaching DocA's appointment -> 403 Forbidden
        mockMvc.perform(post("/api/doctor/consultations")
                .with(docBJwt)
                .contentType(MediaType.APPLICATION_JSON)
                .content(objectMapper.writeValueAsString(Map.of(
                        "appointmentId", apptA.getId().toString(),
                        "diagnosis", "Hijacked appointment"))))
                .andExpect(status().isForbidden());

        // 3. Mismatched patientId (patientB) + DocA's appointment for patientA -> 400 Bad Request
        mockMvc.perform(post("/api/doctor/consultations")
                .with(docAJwt)
                .contentType(MediaType.APPLICATION_JSON)
                .content(objectMapper.writeValueAsString(Map.of(
                        "appointmentId", apptA.getId().toString(),
                        "patientId", patientB.getId().toString(),
                        "diagnosis", "Mismatched record"))))
                .andExpect(status().isBadRequest());

        // 4. Controller @Valid enforced on consultation, prescription, and profile update -> 400 Validation Error
        mockMvc.perform(post("/api/doctor/consultations")
                .with(docAJwt)
                .contentType(MediaType.APPLICATION_JSON)
                .content("{}"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.error").value("Validation Error"));

        mockMvc.perform(post("/api/doctor/prescriptions")
                .with(docAJwt)
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"medicationName\":\"\"}"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.error").value("Validation Error"));

        mockMvc.perform(put("/api/doctor/profile")
                .with(docAJwt)
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"consultationFee\":-50}"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.error").value("Validation Error"));

        // 5. Unauthorized DocB creating prescription for unassigned PatientA -> 403 Forbidden
        mockMvc.perform(post("/api/doctor/prescriptions")
                .with(docBJwt)
                .contentType(MediaType.APPLICATION_JSON)
                .content(objectMapper.writeValueAsString(Map.of(
                        "patientId", patientA.getId().toString(),
                        "medicationName", "Aspirin",
                        "dosage", "75mg"))))
                .andExpect(status().isForbidden());

        // 6. Unauthorized DocB referencing DocA's consultationId (even with clinical relationship if established) -> 403 Forbidden
        mockMvc.perform(post("/api/doctor/prescriptions")
                .with(docBJwt)
                .contentType(MediaType.APPLICATION_JSON)
                .content(objectMapper.writeValueAsString(Map.of(
                        "patientId", patientA.getId().toString(),
                        "consultationId", consA.getId().toString(),
                        "medicationName", "Aspirin",
                        "dosage", "75mg"))))
                .andExpect(status().isForbidden());

        // 7. Cross-patient consultation reference (DocA writes prescription for patientB referencing patientA's consultation) -> 400 Bad Request
        mockMvc.perform(post("/api/doctor/prescriptions")
                .with(docAJwt)
                .contentType(MediaType.APPLICATION_JSON)
                .content(objectMapper.writeValueAsString(Map.of(
                        "patientId", patientB.getId().toString(),
                        "consultationId", consA.getId().toString(),
                        "medicationName", "Clopidogrel",
                        "dosage", "75mg"))))
                .andExpect(status().isBadRequest());

        assertEquals(1, consultationRepository.count());
        assertEquals(0, prescriptionRepository.count());
    }

    @Test
    @DisplayName("Priority 2 & 3: Zero-appointment doctor, ADMIN access to doctor endpoints, lab patient scoping, and non-transactional read-only first access")
    void patientEnumerationDoctorProvisioningAndReadOnlyBoundaryEnforced() throws Exception {
        Patient hospitalPatient = createPatient("PAT-ENUM-1", "Hidden", "Patient", "+91 9800001234", LocalDate.of(1995, 1, 1), "hidden@gmail.com");
        Doctor zeroApptDoctor = createDoctor("zero.doc@medisphere.com", "Zero", "Appointments", "DOC-Z1", "LIC-Z1");

        UUID adminId = UUID.randomUUID();
        User adminUser = new User(adminId, "sys.admin@medisphere.com", UserRole.ADMIN, "Sys", "Admin");
        adminUser.setIsActive(true);
        userRepository.saveAndFlush(adminUser);

        UUID unprovisionedDocUserId = UUID.randomUUID();
        User docUserNoProfile = new User(unprovisionedDocUserId, "unprov.doc@medisphere.com", UserRole.DOCTOR, "Unprov", "Doc");
        docUserNoProfile.setIsActive(true);
        userRepository.saveAndFlush(docUserNoProfile);

        long initialDoctorsCount = doctorRepository.count();

        var zeroDocJwt = jwt().jwt(j -> j.subject(zeroApptDoctor.getUser().getId().toString()))
                .authorities(new SimpleGrantedAuthority("ROLE_DOCTOR"));
        var adminJwt = jwt().jwt(j -> j.subject(adminId.toString()).claim("app_metadata", Map.of("role", "ADMIN")))
                .authorities(new SimpleGrantedAuthority("ROLE_ADMIN"));
        var unprovDocJwt = jwt().jwt(j -> j.subject(unprovisionedDocUserId.toString()))
                .authorities(new SimpleGrantedAuthority("ROLE_DOCTOR"));

        // 1. Doctor with zero appointments receives [] from /api/doctor/patients (no findAll/search fallback) and /dashboard works cleanly
        mockMvc.perform(get("/api/doctor/patients").with(zeroDocJwt))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data", hasSize(0)));

        mockMvc.perform(get("/api/doctor/dashboard").with(zeroDocJwt))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.totalAssignedPatientsCount").value(0));

        // 2. ADMIN accessing doctor endpoints is denied (403) and NEVER auto-provisions a Doctor record
        mockMvc.perform(get("/api/doctor/dashboard").with(adminJwt))
                .andExpect(status().isForbidden());
        mockMvc.perform(get("/api/doctor/patients").with(adminJwt))
                .andExpect(status().isForbidden());
        assertEquals(initialDoctorsCount, doctorRepository.count());

        // 3. DOCTOR user without a doctors row hitting read endpoints does NOT silently create a Doctor row -> 404
        mockMvc.perform(get("/api/doctor/dashboard").with(unprovDocJwt))
                .andExpect(status().isNotFound());
        assertEquals(initialDoctorsCount, doctorRepository.count());

        // 4. First-time patient read-only portal endpoints perform ZERO implicit DB writes outside any test transaction
        UUID freshPatientUserId = UUID.randomUUID();
        long usersBefore = userRepository.count();
        long patientsBefore = patientRepository.count();
        var freshPatientJwt = jwt().jwt(j -> j.subject(freshPatientUserId.toString())
                        .claim("email", "brand.new@gmail.com")
                        .claim("email_verified", true))
                .authorities(new SimpleGrantedAuthority("ROLE_PATIENT"));

        mockMvc.perform(get("/api/patient/dashboard").with(freshPatientJwt))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.patientId").value(nullValue()))
                .andExpect(jsonPath("$.data.upcomingAppointmentsCount").value(0));
        mockMvc.perform(get("/api/patient/appointments").with(freshPatientJwt))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data", hasSize(0)));
        mockMvc.perform(get("/api/patient/records").with(freshPatientJwt))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data", hasSize(0)));
        mockMvc.perform(get("/api/patient/prescriptions").with(freshPatientJwt))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data", hasSize(0)));
        mockMvc.perform(get("/api/patient/doctors/" + zeroApptDoctor.getId()).with(freshPatientJwt))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.totalPatientVisitsWithDoctor").value(0));

        // Confirm zero implicit writes happened during read-only operations
        assertEquals(usersBefore, userRepository.count());
        assertEquals(patientsBefore, patientRepository.count());

        // Explicit provisioning via /api/auth/me writes in read-write transaction
        mockMvc.perform(get("/api/auth/me").with(freshPatientJwt))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.role").value("PATIENT"));
        assertEquals(usersBefore + 1, userRepository.count());
        assertEquals(patientsBefore + 1, patientRepository.count());

        // 5. Lab patient directory excludes patients without lab reports; explicit lookup endpoint remains authorized for lab staff only
        var labJwt = jwt().authorities(new SimpleGrantedAuthority("ROLE_LABORATORY_STAFF"));
        mockMvc.perform(get("/api/laboratory/patients").with(labJwt))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data", hasSize(0)));
        mockMvc.perform(get("/api/laboratory/patients").param("search", "Hidden").with(labJwt))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data", hasSize(0)));

        mockMvc.perform(get("/api/laboratory/patients/lookup").param("search", "Hidden").with(labJwt))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data", hasSize(1)))
                .andExpect(jsonPath("$.data[0].patientCode").value(hospitalPatient.getPatientCode()));

        mockMvc.perform(get("/api/laboratory/patients/lookup").with(zeroDocJwt))
                .andExpect(status().isForbidden());
    }

    @Test
    @DisplayName("Priority 4: Lab SAMPLE_COLLECTED queue alignment, strict workflow re-entry blocking, and lab profile contract persistence")
    void laboratoryQueueStateTransitionsAndProfileContractVerified() throws Exception {
        Patient p = createPatient("PAT-LAB-P4", "Kiran", "Shah", "+91 9855551111", LocalDate.of(1993, 2, 2), "kiran@gmail.com");
        Doctor d = createDoctor("doc.lab.p4@medisphere.com", "Dev", "Patel", "DOC-L4", "LIC-L4");

        UUID labUserId = UUID.randomUUID();
        User labUser = new User(labUserId, "anita.lab@medisphere.com", UserRole.LABORATORY_STAFF, "Anita", "Nair");
        labUser.setPhoneNumber("+91 9812345678");
        labUser.setIsActive(true);
        labUser = userRepository.saveAndFlush(labUser);

        Staff labStaff = new Staff(labUser, "LAB-404", "Pathology", UserRole.LABORATORY_STAFF);
        labStaff.setNotes("Morning bench lead");
        labStaff.setIsActive(true);
        staffRepository.saveAndFlush(labStaff);

        var labJwt = jwt().jwt(j -> j.subject(labUserId.toString()).claim("email", "anita.lab@medisphere.com"))
                .authorities(new SimpleGrantedAuthority("ROLE_LABORATORY_STAFF"));
        var noStaffLabJwt = jwt().jwt(j -> j.subject(UUID.randomUUID().toString()).claim("email", "ghost.lab@medisphere.com"))
                .authorities(new SimpleGrantedAuthority("ROLE_LABORATORY_STAFF"));

        // 1. Missing staff profile fails cleanly with 404 (never silently succeeding)
        mockMvc.perform(get("/api/laboratory/profile").with(noStaffLabJwt))
                .andExpect(status().isNotFound());
        mockMvc.perform(put("/api/laboratory/profile")
                .with(noStaffLabJwt)
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"department\":\"Microbiology & Serology\"}"))
                .andExpect(status().isNotFound());

        // 2. Profile GET & PUT persist firstName, lastName, phoneNumber, department, notes accurately
        mockMvc.perform(get("/api/laboratory/profile").with(labJwt))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.firstName").value("Anita"))
                .andExpect(jsonPath("$.data.phoneNumber").value("+91 9812345678"))
                .andExpect(jsonPath("$.data.staffId").value("LAB-404"));

        mockMvc.perform(put("/api/laboratory/profile")
                .with(labJwt)
                .contentType(MediaType.APPLICATION_JSON)
                .content(objectMapper.writeValueAsString(Map.of(
                        "firstName", "Anita",
                        "lastName", "Menon",
                        "phoneNumber", "+91 9800009999",
                        "department", "Molecular Diagnostics",
                        "notes", "Certified PCR Specialist"))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.lastName").value("Menon"))
                .andExpect(jsonPath("$.data.phoneNumber").value("+91 9800009999"))
                .andExpect(jsonPath("$.data.department").value("Molecular Diagnostics"))
                .andExpect(jsonPath("$.data.notes").value("Certified PCR Specialist"));

        // 3. Complete flow: ORDERED -> SAMPLE_COLLECTED -> IN_PROGRESS (draft) -> COMPLETED (finalized by authenticated staff)
        String createdJson = mockMvc.perform(post("/api/laboratory/requests")
                .with(labJwt)
                .contentType(MediaType.APPLICATION_JSON)
                .content(objectMapper.writeValueAsString(Map.of(
                        "patientId", p.getId().toString(),
                        "doctorId", d.getId().toString(),
                        "testName", "Thyroid Function Panel"))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.status").value("ORDERED"))
                .andReturn().getResponse().getContentAsString();
        String reportId = objectMapper.readTree(createdJson).path("data").path("id").asText();

        mockMvc.perform(post("/api/laboratory/samples/" + reportId + "/collect")
                .with(labJwt)
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"sampleBarcode\":\"BAR-P4-1\",\"specimenType\":\"Blood (SST / Gold Top)\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.status").value("SAMPLE_COLLECTED"))
                .andExpect(jsonPath("$.data.sampleStatus").value("COLLECTED"));

        // PendingTestsPage query (status=SAMPLE_COLLECTED) finds collected specimen; status=ORDERED does not
        mockMvc.perform(get("/api/laboratory/requests").param("status", "SAMPLE_COLLECTED").with(labJwt))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data[*].id", hasItem(reportId)));
        mockMvc.perform(get("/api/laboratory/requests").param("status", "ORDERED").with(labJwt))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data[*].id", not(hasItem(reportId))));

        mockMvc.perform(post("/api/laboratory/tests/" + reportId + "/start").with(labJwt))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.status").value("IN_PROGRESS"));

        // Cannot start again or re-collect when IN_PROGRESS
        mockMvc.perform(post("/api/laboratory/tests/" + reportId + "/start").with(labJwt))
                .andExpect(status().isConflict());
        mockMvc.perform(post("/api/laboratory/samples/" + reportId + "/collect")
                .with(labJwt)
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"sampleBarcode\":\"BAR-P4-DUP\",\"specimenType\":\"Blood (SST / Gold Top)\"}"))
                .andExpect(status().isConflict());

        // Record draft results (finalizeReport = false) -> stays IN_PROGRESS with finalizedAt == null
        mockMvc.perform(patch("/api/laboratory/tests/" + reportId + "/results")
                .with(labJwt)
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"resultSummary\":\"TSH 2.4 mIU/L\",\"finalizeReport\":false}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.status").value("IN_PROGRESS"))
                .andExpect(jsonPath("$.data.finalizedAt").value(nullValue()));

        // Finalize without passing hardcoded name -> uses authenticated staff member's name
        mockMvc.perform(post("/api/laboratory/reports/" + reportId + "/finalize").with(labJwt))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.status").value("COMPLETED"))
                .andExpect(jsonPath("$.data.finalizedBy").value("Anita Menon"));

        // Completed/finalized report cannot re-enter workflow via start, collect, reject, or results edit
        mockMvc.perform(post("/api/laboratory/tests/" + reportId + "/start").with(labJwt))
                .andExpect(status().isConflict());
        mockMvc.perform(patch("/api/laboratory/tests/" + reportId + "/results")
                .with(labJwt)
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"resultSummary\":\"Tampered\",\"finalizeReport\":true}"))
                .andExpect(status().isConflict());
    }

    @Test
    @DisplayName("Priority 5: Staff role transitions deactivate/reactivate Doctor visibility, preserve existing records, and check license conflicts")
    void staffRoleTransitionsAndDoctorVisibilitySync() throws Exception {
        Doctor doc = createDoctor("role.doc@medisphere.com", "Suresh", "Kulkarni", "DOC-RT1", "LIC-RT1");
        Staff docStaff = staffRepository.findByUserId(doc.getUser().getId()).orElseThrow();

        Doctor existingOtherDoc = createDoctor("other.doc@medisphere.com", "Meera", "Joshi", "DOC-RT2", "CONFLICT-LIC");
        User labUser = userRepository.saveAndFlush(new User(UUID.randomUUID(), "promo.staff@medisphere.com", UserRole.LABORATORY_STAFF, "Promo", "User"));
        Staff conflictingLabStaff = staffRepository.saveAndFlush(new Staff(labUser, "CONFLICT-LIC", "Pathology", UserRole.LABORATORY_STAFF));

        var adminJwt = jwt().jwt(j -> j.subject(UUID.randomUUID().toString()).claim("app_metadata", Map.of("role", "ADMIN")))
                .authorities(new SimpleGrantedAuthority("ROLE_ADMIN"));
        var patJwt = jwt().authorities(new SimpleGrantedAuthority("ROLE_PATIENT"));
        var recJwt = jwt().authorities(new SimpleGrantedAuthority("ROLE_RECEPTIONIST"));
        var labJwt = jwt().authorities(new SimpleGrantedAuthority("ROLE_LABORATORY_STAFF"));

        // 1. Reassign DOCTOR -> RECEPTIONIST: Doctor row marked unavailable & excluded from all directories + Doctor workspace
        mockMvc.perform(put("/api/admin/staff/" + docStaff.getId())
                .with(adminJwt)
                .contentType(MediaType.APPLICATION_JSON)
                .content(objectMapper.writeValueAsString(Map.of(
                        "fullName", "Suresh Kulkarni",
                        "department", "Front Desk",
                        "role", "RECEPTIONIST"))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.role").value("RECEPTIONIST"));

        assertFalse(Boolean.TRUE.equals(doctorRepository.findById(doc.getId()).orElseThrow().getIsAvailable()));

        mockMvc.perform(get("/api/patient/doctors").with(patJwt))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data[*].id", not(hasItem(doc.getId().toString()))));
        mockMvc.perform(get("/api/receptionist/doctors/availability").with(recJwt))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data[*].doctorId", not(hasItem(doc.getId().toString()))));
        mockMvc.perform(get("/api/laboratory/doctors").with(labJwt))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data[*].id", not(hasItem(doc.getId().toString()))));

        // 2. Re-promote same staff back to DOCTOR -> reuses existing Doctor record without collision
        mockMvc.perform(put("/api/admin/staff/" + docStaff.getId())
                .with(adminJwt)
                .contentType(MediaType.APPLICATION_JSON)
                .content(objectMapper.writeValueAsString(Map.of(
                        "fullName", "Suresh Kulkarni",
                        "department", "Cardiology",
                        "role", "DOCTOR"))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.role").value("DOCTOR"));

        assertTrue(Boolean.TRUE.equals(doctorRepository.findById(doc.getId()).orElseThrow().getIsAvailable()));
        mockMvc.perform(get("/api/patient/doctors").with(patJwt))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data[*].id", hasItem(doc.getId().toString())));

        // 3. Promoting staff whose staffId clashes with another doctor's licenseNumber fails cleanly -> 400 Bad Request
        assertNotNull(existingOtherDoc.getId());
        mockMvc.perform(put("/api/admin/staff/" + conflictingLabStaff.getId())
                .with(adminJwt)
                .contentType(MediaType.APPLICATION_JSON)
                .content(objectMapper.writeValueAsString(Map.of(
                        "fullName", "Promo User",
                        "department", "Cardiology",
                        "role", "DOCTOR"))))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message", containsString("license")));
    }

    @Test
    @DisplayName("Priority 6: Deactivated sync rejection, walk-in cross-user lockout immunity, generic conflict messages, and receptionist scheduling hardening")
    void mediumSecurityAndSchedulingHardeningVerified() throws Exception {
        // 1. Deactivated user cannot call POST /api/auth/sync-profile -> 403 Forbidden
        UUID deactivatedId = UUID.randomUUID();
        User deactivated = new User(deactivatedId, "locked.user@medisphere.com", UserRole.PATIENT, "Locked", "User");
        deactivated.setIsActive(false);
        userRepository.saveAndFlush(deactivated);

        mockMvc.perform(post("/api/auth/sync-profile")
                .with(jwt().jwt(j -> j.subject(deactivatedId.toString()).claim("email", "changed@gmail.com"))
                        .authorities(new SimpleGrantedAuthority("ROLE_PATIENT")))
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"firstName\":\"Hacked\"}"))
                .andExpect(status().isForbidden());
        assertEquals("Locked", userRepository.findById(deactivatedId).orElseThrow().getFirstName());

        // 2. Walk-in linking: attacker exhausting attempts against victim patientCode does NOT lock out victim
        Patient victimWalkIn = createPatient("PAT-VICTIM-1", "Vikram", "Rao", "+91 9811119999", LocalDate.of(1986, 9, 10), "vikram@gmail.com");
        UUID attackerId = UUID.randomUUID();
        var attackerJwt = jwt().jwt(j -> j.subject(attackerId.toString()).claim("email", "attacker@gmail.com").claim("email_verified", true))
                .authorities(new SimpleGrantedAuthority("ROLE_PATIENT"));
        var victimJwt = jwt().jwt(j -> j.subject(UUID.randomUUID().toString()).claim("email", "vikram@gmail.com").claim("email_verified", true))
                .authorities(new SimpleGrantedAuthority("ROLE_PATIENT"));

        Map<String, Object> badGuess = Map.of(
                "patientCode", "PAT-VICTIM-1",
                "lastName", "Wrong",
                "phoneNumber", "+91 9811119999",
                "dateOfBirth", "1986-09-10"
        );
        for (int i = 0; i < WalkInLinkingRateLimiter.MAX_USER_FAILED_ATTEMPTS; i++) {
            mockMvc.perform(post("/api/patient/link-walkin")
                    .with(attackerJwt)
                    .contentType(MediaType.APPLICATION_JSON)
                    .content(objectMapper.writeValueAsString(badGuess)))
                    .andExpect(status().isBadRequest())
                    .andExpect(jsonPath("$.message", containsString("verification failed")));
        }
        // Attacker is now rate-limited -> 429
        mockMvc.perform(post("/api/patient/link-walkin")
                .with(attackerJwt)
                .contentType(MediaType.APPLICATION_JSON)
                .content(objectMapper.writeValueAsString(badGuess)))
                .andExpect(status().isTooManyRequests());

        // Legitimate victim can still link their walk-in record cleanly -> 200 OK
        Map<String, Object> validLink = Map.of(
                "patientCode", "PAT-VICTIM-1",
                "lastName", "Rao",
                "phoneNumber", "+91 9811119999",
                "dateOfBirth", "1986-09-10"
        );
        mockMvc.perform(post("/api/patient/link-walkin")
                .with(victimJwt)
                .contentType(MediaType.APPLICATION_JSON)
                .content(objectMapper.writeValueAsString(validLink)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.id").value(victimWalkIn.getId().toString()));

        // 3. Receptionist scheduling hardening: strict slot validation, overlap checks, terminal reschedule rejection
        Doctor activeDoc = createDoctor("sched.doc@medisphere.com", "Nisha", "Kapoor", "DOC-SCH1", "LIC-SCH1");
        Doctor doc2 = createDoctor("sched.doc2@medisphere.com", "Arun", "Bose", "DOC-SCH2", "LIC-SCH2");
        var recJwt = jwt().authorities(new SimpleGrantedAuthority("ROLE_RECEPTIONIST"));
        LocalDate tomorrow = LocalDate.now(ZoneOffset.UTC).plusDays(2);

        // Invalid slot format must be rejected (400 Bad Request, never defaulting to 09:00)
        mockMvc.perform(post("/api/receptionist/appointments/allocate")
                .with(recJwt)
                .contentType(MediaType.APPLICATION_JSON)
                .content(objectMapper.writeValueAsString(Map.of(
                        "patientId", victimWalkIn.getId().toString(),
                        "doctorId", activeDoc.getId().toString(),
                        "appointmentDate", tomorrow.toString(),
                        "timeSlot", "INVALID-SLOT"))))
                .andExpect(status().isBadRequest());

        // Valid allocation at 10:00 AM succeeds
        String allocJson = mockMvc.perform(post("/api/receptionist/appointments/allocate")
                .with(recJwt)
                .contentType(MediaType.APPLICATION_JSON)
                .content(objectMapper.writeValueAsString(Map.of(
                        "patientId", victimWalkIn.getId().toString(),
                        "doctorId", activeDoc.getId().toString(),
                        "appointmentDate", tomorrow.toString(),
                        "timeSlot", "10:00 AM"))))
                .andExpect(status().isCreated())
                .andReturn().getResponse().getContentAsString();
        String apptId = objectMapper.readTree(allocJson).path("data").path("id").asText();

        // Patient overlap check blocks allocating victimWalkIn with doc2 at the exact same time -> 409 Conflict
        mockMvc.perform(post("/api/receptionist/appointments/allocate")
                .with(recJwt)
                .contentType(MediaType.APPLICATION_JSON)
                .content(objectMapper.writeValueAsString(Map.of(
                        "patientId", victimWalkIn.getId().toString(),
                        "doctorId", doc2.getId().toString(),
                        "appointmentDate", tomorrow.toString(),
                        "timeSlot", "10:00 AM"))))
                .andExpect(status().isConflict());

        // Rescheduling to past time -> 400 Bad Request
        OffsetDateTime pastStart = OffsetDateTime.now(ZoneOffset.UTC).minusDays(1);
        mockMvc.perform(put("/api/receptionist/appointments/" + apptId + "/reschedule")
                .with(recJwt)
                .contentType(MediaType.APPLICATION_JSON)
                .content(objectMapper.writeValueAsString(Map.of(
                        "newStartTime", pastStart.toString(),
                        "newEndTime", pastStart.plusMinutes(30).toString()))))
                .andExpect(status().isBadRequest());

        // Rescheduling COMPLETED appointment -> 409 Conflict
        mockMvc.perform(put("/api/receptionist/appointments/" + apptId + "/status")
                .with(recJwt)
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"status\":\"COMPLETED\"}"))
                .andExpect(status().isOk());

        OffsetDateTime nextSlot = tomorrow.plusDays(1).atTime(11, 0).atOffset(ZoneOffset.UTC);
        mockMvc.perform(put("/api/receptionist/appointments/" + apptId + "/reschedule")
                .with(recJwt)
                .contentType(MediaType.APPLICATION_JSON)
                .content(objectMapper.writeValueAsString(Map.of(
                        "newStartTime", nextSlot.toString(),
                        "newEndTime", nextSlot.plusMinutes(30).toString()))))
                .andExpect(status().isConflict());

        // Rescheduling to an overlapping patient appointment on another active doctor -> 409 Conflict
        String apptDoc2Json = mockMvc.perform(post("/api/receptionist/appointments/allocate")
                .with(recJwt)
                .contentType(MediaType.APPLICATION_JSON)
                .content(objectMapper.writeValueAsString(Map.of(
                        "patientId", victimWalkIn.getId().toString(),
                        "doctorId", doc2.getId().toString(),
                        "appointmentDate", tomorrow.plusDays(1).toString(),
                        "timeSlot", "11:00 AM"))))
                .andExpect(status().isCreated())
                .andReturn().getResponse().getContentAsString();
        String apptDoc2Id = objectMapper.readTree(apptDoc2Json).path("data").path("id").asText();

        OffsetDateTime overlapWithAppt1 = tomorrow.atTime(10, 0).atOffset(ZoneOffset.UTC);
        mockMvc.perform(put("/api/receptionist/appointments/" + apptDoc2Id + "/reschedule")
                .with(recJwt)
                .contentType(MediaType.APPLICATION_JSON)
                .content(objectMapper.writeValueAsString(Map.of(
                        "newStartTime", overlapWithAppt1.toString(),
                        "newEndTime", overlapWithAppt1.plusMinutes(30).toString()))))
                .andExpect(status().isConflict());

        // Rescheduling when assigned doctor is marked unavailable -> 409 Conflict
        doc2.setIsAvailable(false);
        doctorRepository.saveAndFlush(doc2);
        OffsetDateTime nonConflictTime = tomorrow.plusDays(2).atTime(15, 0).atOffset(ZoneOffset.UTC);
        mockMvc.perform(put("/api/receptionist/appointments/" + apptDoc2Id + "/reschedule")
                .with(recJwt)
                .contentType(MediaType.APPLICATION_JSON)
                .content(objectMapper.writeValueAsString(Map.of(
                        "newStartTime", nonConflictTime.toString(),
                        "newEndTime", nonConflictTime.plusMinutes(30).toString()))))
                .andExpect(status().isConflict());

        // Verify GlobalExceptionHandler returns generic (non-staff) conflict message on non-staff URIs
        com.medisphere.exception.GlobalExceptionHandler geh = new com.medisphere.exception.GlobalExceptionHandler();
        org.springframework.mock.web.MockHttpServletRequest patientReq =
                new org.springframework.mock.web.MockHttpServletRequest("POST", "/api/patient/link-walkin");
        var resp = geh.handleDataIntegrityViolation(
                new org.springframework.dao.DataIntegrityViolationException("duplicate key"),
                patientReq);
        assertEquals(409, resp.getStatusCode().value());
        assertNotNull(resp.getBody());
        assertFalse(resp.getBody().getMessage().toLowerCase().contains("staff record"));

        // Verify /api/public/auth/resolve-staff-identity supports Staff ID, official login ID, and unique personal email in notes
        User recUser = new User(UUID.randomUUID(), "aarti.sharma.receptionist@medisphere.com", UserRole.RECEPTIONIST, "Aarti", "Sharma");
        recUser.setIsActive(true);
        recUser = userRepository.saveAndFlush(recUser);
        Staff recStaff = new Staff(recUser, "REC-9101", "Front Desk", UserRole.RECEPTIONIST);
        recStaff.setStaffLoginId("aarti.sharma.receptionist@medisphere.com");
        recStaff.setNotes("Personal Email: aarti.personal@gmail.com | Shift: Morning");
        recStaff.setIsActive(true);
        staffRepository.saveAndFlush(recStaff);

        mockMvc.perform(post("/api/public/auth/resolve-staff-identity")
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"identifier\":\"REC-9101\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.email").value("aarti.sharma.receptionist@medisphere.com"));

        mockMvc.perform(post("/api/public/auth/resolve-staff-identity")
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"identifier\":\"aarti.personal@gmail.com\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.email").value("aarti.sharma.receptionist@medisphere.com"))
                .andExpect(jsonPath("$.data.staffId").value("REC-9101"));

        mockMvc.perform(post("/api/public/auth/resolve-staff-identity")
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"identifier\":\"aarti.sharma.receptionist@medisphere.com\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.staffId").value("REC-9101"));

        mockMvc.perform(post("/api/public/auth/resolve-staff-identity")
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"identifier\":\"unknown@medisphere.com\"}"))
                .andExpect(status().isNotFound());
    }
}
