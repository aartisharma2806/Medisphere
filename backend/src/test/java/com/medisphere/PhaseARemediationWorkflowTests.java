package com.medisphere;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.medisphere.entity.*;
import com.medisphere.repository.*;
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
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.OffsetDateTime;
import java.util.Map;
import java.util.UUID;

import static org.hamcrest.Matchers.*;
import static org.junit.jupiter.api.Assertions.*;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.jwt;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

/**
 * End-to-end verification tests for Phase A Remediation:
 * - Doctor deactivation / reactivation across Patient, Receptionist, and Laboratory endpoints
 * - User.isActive and Staff.isActive consistency checks
 * - Walk-in billing search null-safety, Admin totalPatients count, allocation & doctor view for user == null
 * - Doctor clinical relationship enforcement for patient details and lab reports
 * - Patient portal dashboard exclusion of unfinalized lab reports
 */
@SpringBootTest
@AutoConfigureMockMvc
@Transactional
@TestPropertySource(properties = {
        "spring.datasource.url=jdbc:h2:mem:medisphere_phase_a_remediation;DB_CLOSE_DELAY=-1;MODE=PostgreSQL",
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
class PhaseARemediationWorkflowTests {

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

    @BeforeEach
    void cleanDb() {
        labReportRepository.deleteAll();
        prescriptionRepository.deleteAll();
        consultationRepository.deleteAll();
        appointmentRepository.deleteAll();
        patientRepository.deleteAll();
        doctorRepository.deleteAll();
        staffRepository.deleteAll();
        userRepository.deleteAll();
    }

    @Test
    @DisplayName("Doctor deactivation hides doctor from directories/slots/booking and reactivation restores availability")
    void doctorDeactivationAndReactivationVisibilityAndBookingEnforced() throws Exception {
        User docUser = userRepository.saveAndFlush(new User(UUID.randomUUID(), "dr.toggle@medisphere.com", UserRole.DOCTOR, "Arjun", "Mehta"));
        Staff docStaff = new Staff(docUser, "DOC-TOG-1", "Cardiology", UserRole.DOCTOR);
        docStaff = staffRepository.saveAndFlush(docStaff);

        Doctor doctor = new Doctor();
        doctor.setUser(docUser);
        doctor.setLicenseNumber("LIC-TOG-1");
        doctor.setSpecialization("Cardiology");
        doctor.setQualification("DM");
        doctor.setConsultationFee(BigDecimal.valueOf(500));
        doctor.setIsAvailable(true);
        doctor = doctorRepository.saveAndFlush(doctor);

        User patUser = userRepository.saveAndFlush(new User(UUID.randomUUID(), "pat.book@gmail.com", UserRole.PATIENT, "Tina", "Das"));
        Patient patient = new Patient();
        patient.setUser(patUser);
        patient.setPatientCode("PAT-BOOK-1");
        patient.setFirstName("Tina");
        patient.setLastName("Das");
        patient.setDateOfBirth(LocalDate.of(1995, 5, 5));
        patient.setGender("Female");
        patient = patientRepository.saveAndFlush(patient);

        var recJwt = jwt().authorities(new SimpleGrantedAuthority("ROLE_RECEPTIONIST"));
        var patJwt = jwt().jwt(j -> j.subject(patUser.getId().toString()).claim("email", "pat.book@gmail.com"))
                .authorities(new SimpleGrantedAuthority("ROLE_PATIENT"));
        var labJwt = jwt().authorities(new SimpleGrantedAuthority("ROLE_LABORATORY_STAFF"));

        // 1. Active doctor visible across Patient, Receptionist, and Lab directories
        mockMvc.perform(get("/api/patient/doctors").with(patJwt))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data", hasSize(1)));
        mockMvc.perform(get("/api/receptionist/doctors/availability").with(recJwt))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data", hasSize(1)));
        mockMvc.perform(get("/api/receptionist/dashboard").with(recJwt))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.availableDoctors").value(1));
        mockMvc.perform(get("/api/laboratory/doctors").with(labJwt))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data", hasSize(1)));

        // 2. Deactivate doctor via Staff status endpoint -> hides across directories, clears slots, blocks booking
        mockMvc.perform(patch("/api/receptionist/staff/" + docStaff.getId() + "/status")
                .with(recJwt)
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"isActive\":false}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.isActive").value(false));

        assertFalse(Boolean.TRUE.equals(doctorRepository.findById(doctor.getId()).orElseThrow().getIsAvailable()));

        mockMvc.perform(get("/api/patient/doctors").with(patJwt))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data", hasSize(0)));
        mockMvc.perform(get("/api/receptionist/doctors/availability").with(recJwt))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data", hasSize(0)));
        mockMvc.perform(get("/api/receptionist/dashboard").with(recJwt))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.availableDoctors").value(0));
        mockMvc.perform(get("/api/laboratory/doctors").with(labJwt))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data", hasSize(0)));

        LocalDate tomorrow = LocalDate.now().plusDays(1);
        mockMvc.perform(get("/api/patient/doctors/" + doctor.getId() + "/slots")
                .param("date", tomorrow.toString())
                .with(patJwt))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.isDoctorAvailable").value(false))
                .andExpect(jsonPath("$.data.availableSlots", hasSize(0)));

        mockMvc.perform(post("/api/patient/appointments/book")
                .with(patJwt)
                .contentType(MediaType.APPLICATION_JSON)
                .content(objectMapper.writeValueAsString(Map.of(
                        "doctorId", doctor.getId().toString(),
                        "appointmentDate", tomorrow.toString(),
                        "appointmentTime", "10:00 AM",
                        "reasonForVisit", "Checkup"))))
                .andExpect(status().isConflict());

        mockMvc.perform(post("/api/receptionist/appointments/allocate")
                .with(recJwt)
                .contentType(MediaType.APPLICATION_JSON)
                .content(objectMapper.writeValueAsString(Map.of(
                        "patientId", patient.getId().toString(),
                        "doctorId", doctor.getId().toString(),
                        "appointmentDate", tomorrow.toString(),
                        "timeSlot", "10:00 AM",
                        "reasonForVisit", "Desk Checkup"))))
                .andExpect(status().isConflict());

        // 3. Direct User.isActive=false alone (even with Doctor.isAvailable=true) also blocks visibility & booking
        Doctor reloaded = doctorRepository.findById(doctor.getId()).orElseThrow();
        reloaded.setIsAvailable(true);
        doctorRepository.saveAndFlush(reloaded);
        Staff staffReloaded = staffRepository.findById(docStaff.getId()).orElseThrow();
        staffReloaded.setIsActive(true);
        staffRepository.saveAndFlush(staffReloaded);
        User userReloaded = userRepository.findById(docUser.getId()).orElseThrow();
        userReloaded.setIsActive(false);
        userRepository.saveAndFlush(userReloaded);

        mockMvc.perform(get("/api/patient/doctors").with(patJwt))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data", hasSize(0)));

        // 4. Reactivate via updateStaffStatus -> full visibility & booking restored
        mockMvc.perform(patch("/api/receptionist/staff/" + docStaff.getId() + "/status")
                .with(recJwt)
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"isActive\":true}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.isActive").value(true));

        mockMvc.perform(get("/api/patient/doctors").with(patJwt))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data", hasSize(1)))
                .andExpect(jsonPath("$.data[0].isAvailable").value(true));

        mockMvc.perform(post("/api/patient/appointments/book")
                .with(patJwt)
                .contentType(MediaType.APPLICATION_JSON)
                .content(objectMapper.writeValueAsString(Map.of(
                        "doctorId", doctor.getId().toString(),
                        "appointmentDate", tomorrow.toString(),
                        "appointmentTime", "10:00 AM",
                        "reasonForVisit", "Follow-up"))))
                .andExpect(status().isOk());
    }

    @Test
    @DisplayName("Walk-in patient (user=null) supports appointment allocation, null-safe billing search, admin patient count, and doctor details")
    void walkInBillingCountAllocationAndDoctorDetailsWorkSafely() throws Exception {
        User docUser = userRepository.saveAndFlush(new User(UUID.randomUUID(), "dr.walkin@medisphere.com", UserRole.DOCTOR, "Rohan", "Sinha"));
        Doctor doctor = new Doctor();
        doctor.setUser(docUser);
        doctor.setLicenseNumber("LIC-WI-01");
        doctor.setSpecialization("General Medicine");
        doctor.setQualification("MBBS, MD");
        doctor.setConsultationFee(BigDecimal.valueOf(200));
        doctor.setIsAvailable(true);
        doctor = doctorRepository.saveAndFlush(doctor);

        // Walk-in #1 with blank name (triggers minimal/unknown name path) and user=null
        Patient minimalWalkIn = new Patient();
        minimalWalkIn.setUser(null);
        minimalWalkIn.setPatientCode("PAT-WI-MIN");
        minimalWalkIn.setDateOfBirth(LocalDate.of(1988, 2, 14));
        minimalWalkIn.setGender("Other");
        minimalWalkIn = patientRepository.saveAndFlush(minimalWalkIn);

        // Walk-in #2 with standard demographics and user=null
        Patient namedWalkIn = new Patient();
        namedWalkIn.setUser(null);
        namedWalkIn.setPatientCode("PAT-WI-02");
        namedWalkIn.setFirstName("Ramesh");
        namedWalkIn.setLastName("Kumar");
        namedWalkIn.setPhoneNumber("+91 9800001111");
        namedWalkIn.setDateOfBirth(LocalDate.of(1985, 7, 20));
        namedWalkIn.setGender("Male");
        namedWalkIn = patientRepository.saveAndFlush(namedWalkIn);

        var recJwt = jwt().authorities(new SimpleGrantedAuthority("ROLE_RECEPTIONIST"));
        var adminJwt = jwt().jwt(j -> j.subject(UUID.randomUUID().toString()).claim("app_metadata", Map.of("role", "ADMIN")))
                .authorities(new SimpleGrantedAuthority("ROLE_ADMIN"));
        var docJwt = jwt().jwt(j -> j.subject(docUser.getId().toString()).claim("email", "dr.walkin@medisphere.com"))
                .authorities(new SimpleGrantedAuthority("ROLE_DOCTOR"));

        LocalDate tomorrow = LocalDate.now().plusDays(1);

        // Allocate both walk-ins to doctor
        mockMvc.perform(post("/api/receptionist/appointments/allocate")
                .with(recJwt)
                .contentType(MediaType.APPLICATION_JSON)
                .content(objectMapper.writeValueAsString(Map.of(
                        "patientId", minimalWalkIn.getId().toString(),
                        "doctorId", doctor.getId().toString(),
                        "appointmentDate", tomorrow.toString(),
                        "timeSlot", "09:00 AM",
                        "isWalkIn", true))))
                .andExpect(status().isCreated());

        mockMvc.perform(post("/api/receptionist/appointments/allocate")
                .with(recJwt)
                .contentType(MediaType.APPLICATION_JSON)
                .content(objectMapper.writeValueAsString(Map.of(
                        "patientId", namedWalkIn.getId().toString(),
                        "doctorId", doctor.getId().toString(),
                        "appointmentDate", tomorrow.toString(),
                        "timeSlot", "09:30 AM",
                        "isWalkIn", true))))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.data.patientName").value("Ramesh Kumar"));

        // Billing search with walk-in minimal name must not throw NPE
        mockMvc.perform(get("/api/receptionist/billing")
                .param("search", "PAT-WI-MIN")
                .with(recJwt))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data", hasSize(1)))
                .andExpect(jsonPath("$.data[0].patientCode").value("PAT-WI-MIN"));

        mockMvc.perform(get("/api/receptionist/billing")
                .param("search", "Ramesh")
                .with(recJwt))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data", hasSize(1)));

        // Admin dashboard statistics totalPatients counts walk-in patients even with 0 PATIENT profiles
        mockMvc.perform(get("/api/admin/dashboard").with(adminJwt))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.totalPatients").value(2));

        // Doctor patient details works cleanly when walk-in Patient.user == null
        mockMvc.perform(get("/api/doctor/patients/" + namedWalkIn.getId()).with(docJwt))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.patient.patientCode").value("PAT-WI-02"))
                .andExpect(jsonPath("$.data.patient.fullName").value("Ramesh Kumar"));
    }

    @Test
    @DisplayName("Doctors require clinical relationship for patient details/lab reports and Patient dashboard hides unfinalized lab results")
    void doctorClinicalRelationshipAndPatientFinalizedLabVisibilityEnforced() throws Exception {
        User docAUser = userRepository.saveAndFlush(new User(UUID.randomUUID(), "dr.a@medisphere.com", UserRole.DOCTOR, "Alice", "Clinician"));
        Doctor docA = new Doctor();
        docA.setUser(docAUser);
        docA.setLicenseNumber("LIC-CA-1");
        docA.setSpecialization("Internal Medicine");
        docA.setQualification("MD");
        docA.setConsultationFee(BigDecimal.valueOf(250));
        docA = doctorRepository.saveAndFlush(docA);

        User docBUser = userRepository.saveAndFlush(new User(UUID.randomUUID(), "dr.b@medisphere.com", UserRole.DOCTOR, "Bob", "Unassigned"));
        Doctor docB = new Doctor();
        docB.setUser(docBUser);
        docB.setLicenseNumber("LIC-CB-2");
        docB.setSpecialization("Dermatology");
        docB.setQualification("MD");
        docB.setConsultationFee(BigDecimal.valueOf(250));
        docB = doctorRepository.saveAndFlush(docB);

        User patUser = userRepository.saveAndFlush(new User(UUID.randomUUID(), "pat.labvis@gmail.com", UserRole.PATIENT, "Maya", "Verma"));
        Patient patient = new Patient();
        patient.setUser(patUser);
        patient.setPatientCode("PAT-LV-1");
        patient.setFirstName("Maya");
        patient.setLastName("Verma");
        patient.setDateOfBirth(LocalDate.of(1992, 3, 18));
        patient.setGender("Female");
        patient = patientRepository.saveAndFlush(patient);

        // LabReport #1: Draft / IN_PROGRESS with preliminary resultSummary -> NOT finalized
        LabReport draftReport = new LabReport();
        draftReport.setPatient(patient);
        draftReport.setDoctor(docA);
        draftReport.setTestName("Draft Thyroid Panel");
        draftReport.setCategory("Endocrinology");
        draftReport.setStatus("IN_PROGRESS");
        draftReport.setSampleStatus("COLLECTED");
        draftReport.setResultSummary("PRELIMINARY SECRET RESULT");
        labReportRepository.saveAndFlush(draftReport);

        // LabReport #2: Completed & Finalized
        LabReport finalizedReport = new LabReport();
        finalizedReport.setPatient(patient);
        finalizedReport.setDoctor(docA);
        finalizedReport.setTestName("Finalized CBC");
        finalizedReport.setCategory("Hematology");
        finalizedReport.setStatus("COMPLETED");
        finalizedReport.setSampleStatus("COLLECTED");
        finalizedReport.setResultSummary("Normal CBC");
        finalizedReport.setCompletedAt(OffsetDateTime.now());
        finalizedReport.setFinalizedAt(OffsetDateTime.now());
        finalizedReport.setFinalizedBy("Lab Tech");
        labReportRepository.saveAndFlush(finalizedReport);

        var docAJwt = jwt().jwt(j -> j.subject(docAUser.getId().toString()).claim("email", "dr.a@medisphere.com"))
                .authorities(new SimpleGrantedAuthority("ROLE_DOCTOR"));
        var docBJwt = jwt().jwt(j -> j.subject(docBUser.getId().toString()).claim("email", "dr.b@medisphere.com"))
                .authorities(new SimpleGrantedAuthority("ROLE_DOCTOR"));
        var patJwt = jwt().jwt(j -> j.subject(patUser.getId().toString()).claim("email", "pat.labvis@gmail.com"))
                .authorities(new SimpleGrantedAuthority("ROLE_PATIENT"));

        // Unassigned Doctor B cannot view Patient's details or lab reports -> 403 Forbidden
        mockMvc.perform(get("/api/doctor/patients/" + patient.getId()).with(docBJwt))
                .andExpect(status().isForbidden());
        mockMvc.perform(get("/api/doctor/lab-reports")
                .param("patientId", patient.getId().toString())
                .with(docBJwt))
                .andExpect(status().isForbidden());

        // Assigned Doctor A (ordered lab reports for Patient) can view both
        mockMvc.perform(get("/api/doctor/patients/" + patient.getId()).with(docAJwt))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.labReports", hasSize(2)));
        mockMvc.perform(get("/api/doctor/lab-reports")
                .param("patientId", patient.getId().toString())
                .with(docAJwt))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data", hasSize(2)));

        // Patient dashboard counts ONLY finalized report and excludes draft/preliminary lab summary
        mockMvc.perform(get("/api/patient/dashboard").with(patJwt))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.availableLabReportsCount").value(1))
                .andExpect(jsonPath("$.data.recentActivities[?(@.type=='LAB_REPORT')]", hasSize(1)))
                .andExpect(jsonPath("$.data.recentActivities[?(@.type=='LAB_REPORT')].title", contains("Diagnostic Report: Finalized CBC")))
                .andExpect(jsonPath("$.data.recentActivities[*].subtitle", not(hasItem(containsString("PRELIMINARY SECRET RESULT")))));
    }
}

