package com.medisphere;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.medisphere.dto.LinkWalkInPatientDto;
import com.medisphere.entity.*;
import com.medisphere.repository.*;
import com.medisphere.service.PatientService;
import com.medisphere.service.WalkInLinkingRateLimiter;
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
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.OffsetDateTime;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.concurrent.*;

import static org.hamcrest.Matchers.*;
import static org.junit.jupiter.api.Assertions.*;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.jwt;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

/**
 * Integration tests covering Phase A walk-in patient intake/linking, patient record ownership,
 * and laboratory request/sample validation and payload alignment.
 */
@SpringBootTest
@AutoConfigureMockMvc
@Transactional
@TestPropertySource(properties = {
        "spring.datasource.url=jdbc:h2:mem:medisphere_phase_a_walkin_lab;DB_CLOSE_DELAY=-1;MODE=PostgreSQL",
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
class PhaseAWalkInPatientAndLabWorkflowTests {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private PatientRepository patientRepository;

    @Autowired
    private DoctorRepository doctorRepository;

    @Autowired
    private AppointmentRepository appointmentRepository;

    @Autowired
    private ConsultationRepository consultationRepository;

    @Autowired
    private PrescriptionRepository prescriptionRepository;

    @Autowired
    private LabReportRepository labReportRepository;

    @Autowired
    private PatientService patientService;

    @Autowired
    private WalkInLinkingRateLimiter walkInLinkingRateLimiter;

    @BeforeEach
    void cleanDb() {
        walkInLinkingRateLimiter.clearAll();
        labReportRepository.deleteAll();
        prescriptionRepository.deleteAll();
        consultationRepository.deleteAll();
        appointmentRepository.deleteAll();
        patientRepository.deleteAll();
        doctorRepository.deleteAll();
        userRepository.deleteAll();
    }

    @Test
    @DisplayName("Walk-in patient registration without email succeeds with user=null and search returns walk-in demographics")
    void walkInPatientWithoutEmailPersistsNullUserAndSearchWorks() throws Exception {
        Map<String, Object> intakePayload = new LinkedHashMap<>();
        intakePayload.put("firstName", "Rohan");
        intakePayload.put("lastName", "Mehta");
        intakePayload.put("dateOfBirth", "1990-05-14");
        intakePayload.put("gender", "Male");
        intakePayload.put("phoneNumber", "+91 9876501234");
        intakePayload.put("email", "");
        intakePayload.put("bloodGroup", "O+");
        intakePayload.put("addressLine", "12 Park Avenue");
        intakePayload.put("emergencyContactName", "Kavita Mehta");
        intakePayload.put("emergencyContactPhone", "+91 9876509999");

        mockMvc.perform(post("/api/receptionist/patients")
                .with(jwt().authorities(new SimpleGrantedAuthority("ROLE_RECEPTIONIST")))
                .contentType(MediaType.APPLICATION_JSON)
                .content(objectMapper.writeValueAsString(intakePayload)))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.success").value(true))
                .andExpect(jsonPath("$.data.firstName").value("Rohan"))
                .andExpect(jsonPath("$.data.lastName").value("Mehta"))
                .andExpect(jsonPath("$.data.fullName").value("Rohan Mehta"))
                .andExpect(jsonPath("$.data.phoneNumber").value("+91 9876501234"))
                .andExpect(jsonPath("$.data.isProfileComplete").value(true));

        // Zero synthetic User rows inserted in profiles
        assertEquals(0, userRepository.count());
        assertEquals(1, patientRepository.count());
        Patient saved = patientRepository.findAll().get(0);
        assertNull(saved.getUser());
        assertEquals("Rohan", saved.getFirstName());
        assertEquals("Mehta", saved.getLastName());

        // Receptionist patient search finds walk-in by firstName or phone
        mockMvc.perform(get("/api/receptionist/patients")
                .param("query", "Rohan")
                .with(jwt().authorities(new SimpleGrantedAuthority("ROLE_RECEPTIONIST"))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data", hasSize(1)))
                .andExpect(jsonPath("$.data[0].patientCode").value(saved.getPatientCode()))
                .andExpect(jsonPath("$.data[0].fullName").value("Rohan Mehta"));
    }

    @Test
    @DisplayName("Walk-in patient account linking enforces verification checks and blocks duplicate linking")
    void walkInLinkingVerificationPassFailAndDuplicateBlocked() throws Exception {
        Patient walkIn = new Patient();
        walkIn.setUser(null);
        walkIn.setPatientCode("PAT-77001");
        walkIn.setFirstName("Priya");
        walkIn.setLastName("Kapoor");
        walkIn.setPhoneNumber("+91 9811112222");
        walkIn.setContactEmail("priya.walkin@gmail.com");
        walkIn.setDateOfBirth(LocalDate.of(1993, 8, 20));
        walkIn.setGender("Female");
        walkIn = patientRepository.saveAndFlush(walkIn);

        UUID authUserId1 = UUID.randomUUID();

        // 1. Mismatched contact email -> generic 400 Bad Request (must not reveal which field mismatched)
        Map<String, Object> linkPayload = Map.of(
                "patientCode", "PAT-77001",
                "lastName", "Kapoor",
                "phoneNumber", "+91 9811112222",
                "dateOfBirth", "1993-08-20"
        );
        mockMvc.perform(post("/api/patient/link-walkin")
                .with(jwt().jwt(j -> j.subject(authUserId1.toString()).claim("email", "other@gmail.com").claim("email_verified", true))
                        .authorities(new SimpleGrantedAuthority("ROLE_PATIENT")))
                .contentType(MediaType.APPLICATION_JSON)
                .content(objectMapper.writeValueAsString(linkPayload)))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message", containsString("verification failed")))
                .andExpect(jsonPath("$.message", not(containsString("contact email"))))
                .andExpect(jsonPath("$.message", not(containsString("last name"))));

        assertNull(patientRepository.findById(walkIn.getId()).orElseThrow().getUser());

        // 1b. Unverified email claim -> 400 Bad Request
        mockMvc.perform(post("/api/patient/link-walkin")
                .with(jwt().jwt(j -> j.subject(authUserId1.toString()).claim("email", "priya.walkin@gmail.com").claim("email_verified", false))
                        .authorities(new SimpleGrantedAuthority("ROLE_PATIENT")))
                .contentType(MediaType.APPLICATION_JSON)
                .content(objectMapper.writeValueAsString(linkPayload)))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message", containsString("verified")));

        // 1c. Mismatched last name -> generic 400 Bad Request
        Map<String, Object> wrongLastNamePayload = Map.of(
                "patientCode", "PAT-77001",
                "lastName", "WrongName",
                "phoneNumber", "+91 9811112222",
                "dateOfBirth", "1993-08-20"
        );
        mockMvc.perform(post("/api/patient/link-walkin")
                .with(jwt().jwt(j -> j.subject(authUserId1.toString()).claim("email", "priya.walkin@gmail.com").claim("email_verified", true))
                        .authorities(new SimpleGrantedAuthority("ROLE_PATIENT")))
                .contentType(MediaType.APPLICATION_JSON)
                .content(objectMapper.writeValueAsString(wrongLastNamePayload)))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message", containsString("verification failed")))
                .andExpect(jsonPath("$.message", not(containsString("last name"))));

        // 2. Mismatched phone number -> generic 400 Bad Request
        Map<String, Object> wrongPhonePayload = Map.of(
                "patientCode", "PAT-77001",
                "lastName", "Kapoor",
                "phoneNumber", "+91 9999999999",
                "dateOfBirth", "1993-08-20"
        );
        mockMvc.perform(post("/api/patient/link-walkin")
                .with(jwt().jwt(j -> j.subject(authUserId1.toString()).claim("email", "priya.walkin@gmail.com").claim("email_verified", true))
                        .authorities(new SimpleGrantedAuthority("ROLE_PATIENT")))
                .contentType(MediaType.APPLICATION_JSON)
                .content(objectMapper.writeValueAsString(wrongPhonePayload)))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message", containsString("verification failed")))
                .andExpect(jsonPath("$.message", not(containsString("phone number"))));

        // 3. Valid verification -> links cleanly
        mockMvc.perform(post("/api/patient/link-walkin")
                .with(jwt().jwt(j -> j.subject(authUserId1.toString()).claim("email", "priya.walkin@gmail.com").claim("email_verified", true))
                        .authorities(new SimpleGrantedAuthority("ROLE_PATIENT")))
                .contentType(MediaType.APPLICATION_JSON)
                .content(objectMapper.writeValueAsString(linkPayload)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.patientCode").value("PAT-77001"))
                .andExpect(jsonPath("$.data.fullName").value("Priya Kapoor"));

        Patient linked = patientRepository.findById(walkIn.getId()).orElseThrow();
        assertNotNull(linked.getUser());
        assertEquals(authUserId1, linked.getUser().getId());

        // 4. Second user attempting to link the same walk-in record -> 409 Conflict
        UUID authUserId2 = UUID.randomUUID();
        mockMvc.perform(post("/api/patient/link-walkin")
                .with(jwt().jwt(j -> j.subject(authUserId2.toString()).claim("email", "priya.walkin@gmail.com").claim("email_verified", true))
                        .authorities(new SimpleGrantedAuthority("ROLE_PATIENT")))
                .contentType(MediaType.APPLICATION_JSON)
                .content(objectMapper.writeValueAsString(linkPayload)))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.message", containsString("already linked")));

        assertEquals(authUserId1, patientRepository.findById(walkIn.getId()).orElseThrow().getUser().getId());
    }

    @Test
    @DisplayName("Patient ownership prevents accessing another patient's appointment, medical record, or prescription")
    void patientOwnershipIsolationEnforced() throws Exception {
        UUID userAId = UUID.randomUUID();
        User userA = userRepository.saveAndFlush(new User(userAId, "patient.a@gmail.com", UserRole.PATIENT, "Alice", "One"));
        Patient patientA = new Patient();
        patientA.setUser(userA);
        patientA.setPatientCode("PAT-88001");
        patientA.setDateOfBirth(LocalDate.of(1992, 1, 10));
        patientA.setGender("Female");
        patientA = patientRepository.saveAndFlush(patientA);

        UUID userBId = UUID.randomUUID();
        User userB = userRepository.saveAndFlush(new User(userBId, "patient.b@gmail.com", UserRole.PATIENT, "Bob", "Two"));
        Patient patientB = new Patient();
        patientB.setUser(userB);
        patientB.setPatientCode("PAT-88002");
        patientB.setDateOfBirth(LocalDate.of(1991, 2, 15));
        patientB.setGender("Male");
        patientRepository.saveAndFlush(patientB);

        User docUser = userRepository.saveAndFlush(new User(UUID.randomUUID(), "dr.owner@medisphere.com", UserRole.DOCTOR, "Sarah", "Mitchell"));
        Doctor doctor = new Doctor();
        doctor.setUser(docUser);
        doctor.setLicenseNumber("LIC-OWN-001");
        doctor.setSpecialization("Internal Medicine");
        doctor.setQualification("MD");
        doctor.setConsultationFee(BigDecimal.valueOf(250));
        doctor = doctorRepository.saveAndFlush(doctor);

        Appointment apptA = new Appointment();
        apptA.setAppointmentNumber("APT-OWN-1");
        apptA.setPatient(patientA);
        apptA.setDoctor(doctor);
        apptA.setScheduledStartTime(OffsetDateTime.now().plusDays(1));
        apptA.setScheduledEndTime(OffsetDateTime.now().plusDays(1).plusMinutes(30));
        apptA.setStatus("SCHEDULED");
        apptA = appointmentRepository.saveAndFlush(apptA);

        Consultation consA = new Consultation();
        consA.setAppointment(apptA);
        consA.setPatient(patientA);
        consA.setDoctor(doctor);
        consA.setChiefComplaint("Migraine");
        consA.setDiagnosis("Tension Headache");
        consA.setStatus("COMPLETED");
        consA = consultationRepository.saveAndFlush(consA);

        Prescription rxA = new Prescription();
        rxA.setConsultation(consA);
        rxA.setPatient(patientA);
        rxA.setDoctor(doctor);
        rxA.setMedicationName("Sumatriptan");
        rxA.setDosage("50mg");
        rxA.setFrequency("PRN");
        rxA.setDuration("5 days");
        rxA.setStatus("ACTIVE");
        rxA = prescriptionRepository.saveAndFlush(rxA);

        // Patient B cannot read or cancel Patient A's records/appointments/prescriptions
        mockMvc.perform(get("/api/patient/records/" + consA.getId())
                .with(jwt().jwt(j -> j.subject(userBId.toString()).claim("email", "patient.b@gmail.com"))
                        .authorities(new SimpleGrantedAuthority("ROLE_PATIENT"))))
                .andExpect(status().isForbidden());

        mockMvc.perform(get("/api/patient/prescriptions/" + rxA.getId())
                .with(jwt().jwt(j -> j.subject(userBId.toString()).claim("email", "patient.b@gmail.com"))
                        .authorities(new SimpleGrantedAuthority("ROLE_PATIENT"))))
                .andExpect(status().isForbidden());

        mockMvc.perform(get("/api/patient/appointments/" + apptA.getId())
                .with(jwt().jwt(j -> j.subject(userBId.toString()).claim("email", "patient.b@gmail.com"))
                        .authorities(new SimpleGrantedAuthority("ROLE_PATIENT"))))
                .andExpect(status().isForbidden());

        mockMvc.perform(put("/api/patient/appointments/" + apptA.getId() + "/cancel")
                .with(jwt().jwt(j -> j.subject(userBId.toString()).claim("email", "patient.b@gmail.com"))
                        .authorities(new SimpleGrantedAuthority("ROLE_PATIENT")))
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"reason\":\"Unauthorized attempt\"}"))
                .andExpect(status().isForbidden());
    }

    @Test
    @DisplayName("Laboratory endpoints validate required patientId/doctorId/specimenType/reason and expose ordering doctors")
    void laboratoryValidationAndOrderCollectionFlow() throws Exception {
        Patient walkIn = new Patient();
        walkIn.setUser(null);
        walkIn.setPatientCode("PAT-99001");
        walkIn.setFirstName("Neha");
        walkIn.setLastName("Verma");
        walkIn.setPhoneNumber("+91 9833334444");
        walkIn.setDateOfBirth(LocalDate.of(1995, 3, 25));
        walkIn.setGender("Female");
        walkIn = patientRepository.saveAndFlush(walkIn);

        User docUser = userRepository.saveAndFlush(new User(UUID.randomUUID(), "dr.laborder@medisphere.com", UserRole.DOCTOR, "Vikram", "Patel"));
        Doctor doctor = new Doctor();
        doctor.setUser(docUser);
        doctor.setLicenseNumber("LIC-LAB-009");
        doctor.setSpecialization("Hematology");
        doctor.setQualification("MD, Pathology");
        doctor.setConsultationFee(BigDecimal.valueOf(300));
        doctor = doctorRepository.saveAndFlush(doctor);

        // 1. Missing required fields -> 400 Validation Error
        mockMvc.perform(post("/api/laboratory/requests")
                .with(jwt().authorities(new SimpleGrantedAuthority("ROLE_LABORATORY_STAFF")))
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"testName\":\"\"}"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.error").value("Validation Error"))
                .andExpect(jsonPath("$.details", hasItem(containsString("patientId:"))))
                .andExpect(jsonPath("$.details", hasItem(containsString("doctorId:"))));

        // 2. Nonexistent doctorId -> 404 Not Found (never falls back to another doctor)
        Map<String, Object> badDocOrder = Map.of(
                "patientId", walkIn.getId().toString(),
                "doctorId", UUID.randomUUID().toString(),
                "testName", "Complete Blood Count (CBC)"
        );
        mockMvc.perform(post("/api/laboratory/requests")
                .with(jwt().authorities(new SimpleGrantedAuthority("ROLE_LABORATORY_STAFF")))
                .contentType(MediaType.APPLICATION_JSON)
                .content(objectMapper.writeValueAsString(badDocOrder)))
                .andExpect(status().isNotFound());

        // 3. Lookup endpoints expose registered patients (including walk-ins) and doctors
        mockMvc.perform(get("/api/laboratory/patients/lookup")
                .with(jwt().authorities(new SimpleGrantedAuthority("ROLE_LAB_STAFF"))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data[0].fullName").value("Neha Verma"));

        mockMvc.perform(get("/api/laboratory/doctors")
                .with(jwt().authorities(new SimpleGrantedAuthority("ROLE_LAB_STAFF"))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data[0].fullName").value("Dr. Vikram Patel"));

        // 4. Valid order creation returns doctorName, patientName, and notes
        Map<String, Object> validOrder = Map.of(
                "patientId", walkIn.getId().toString(),
                "doctorId", doctor.getId().toString(),
                "testName", "Complete Blood Count (CBC)",
                "category", "Hematology",
                "specimenType", "Blood (EDTA)",
                "priority", "STAT",
                "notes", "Pre-operative workup"
        );
        String createdJson = mockMvc.perform(post("/api/laboratory/requests")
                .with(jwt().authorities(new SimpleGrantedAuthority("ROLE_LABORATORY_STAFF")))
                .contentType(MediaType.APPLICATION_JSON)
                .content(objectMapper.writeValueAsString(validOrder)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.patientName").value("Neha Verma"))
                .andExpect(jsonPath("$.data.doctorName").value("Dr. Vikram Patel"))
                .andExpect(jsonPath("$.data.notes").value("Pre-operative workup"))
                .andReturn().getResponse().getContentAsString();

        String reportId = objectMapper.readTree(createdJson).path("data").path("id").asText();

        // 5. Collect sample validation + aligned specimenType payload
        mockMvc.perform(post("/api/laboratory/samples/" + reportId + "/collect")
                .with(jwt().authorities(new SimpleGrantedAuthority("ROLE_LAB_STAFF")))
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"sampleBarcode\":\"BAR-001\",\"specimenType\":\"\"}"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.details", hasItem(containsString("specimenType:"))));

        mockMvc.perform(post("/api/laboratory/samples/" + reportId + "/collect")
                .with(jwt().authorities(new SimpleGrantedAuthority("ROLE_LAB_STAFF")))
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"sampleBarcode\":\"BAR-001\",\"specimenType\":\"Blood (EDTA / Lavender Top)\",\"collectedBy\":\"Ananya\",\"notes\":\"Clean draw\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.sampleStatus").value("COLLECTED"))
                .andExpect(jsonPath("$.data.specimenType").value("Blood (EDTA / Lavender Top)"));

        // 6. Reject sample validation (reason required -> 400; valid reason -> 200)
        mockMvc.perform(post("/api/laboratory/samples/" + reportId + "/reject")
                .with(jwt().authorities(new SimpleGrantedAuthority("ROLE_LAB_STAFF")))
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"reason\":\"\"}"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.details", hasItem(containsString("reason:"))));

        mockMvc.perform(post("/api/laboratory/samples/" + reportId + "/reject")
                .with(jwt().authorities(new SimpleGrantedAuthority("ROLE_LAB_STAFF")))
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"reason\":\"HEMOLYZED\",\"notes\":\"Recollection requested\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.sampleStatus").value("REJECTED"))
                .andExpect(jsonPath("$.data.sampleRejectionReason").value("HEMOLYZED"));
    }

    @Test
    @Transactional(propagation = Propagation.NOT_SUPPORTED)
    @DisplayName("Concurrent walk-in linking allows only one caller to bind while the competing caller fails cleanly")
    void concurrentWalkInLinkingPermitsOnlySingleWinner() throws Exception {
        Patient walkIn = new Patient();
        walkIn.setUser(null);
        walkIn.setPatientCode("PAT-CONC-1");
        walkIn.setFirstName("Concurrent");
        walkIn.setLastName("Patient");
        walkIn.setPhoneNumber("+91 9844445555");
        walkIn.setDateOfBirth(LocalDate.of(1989, 12, 1));
        walkIn.setGender("Male");
        walkIn = patientRepository.saveAndFlush(walkIn);

        UUID user1 = UUID.randomUUID();
        UUID user2 = UUID.randomUUID();
        LinkWalkInPatientDto dto1 = new LinkWalkInPatientDto();
        dto1.setPatientCode("PAT-CONC-1");
        dto1.setLastName("Patient");
        dto1.setPhoneNumber("+91 9844445555");
        dto1.setDateOfBirth(LocalDate.of(1989, 12, 1));

        ExecutorService pool = Executors.newFixedThreadPool(2);
        CountDownLatch ready = new CountDownLatch(2);
        CountDownLatch start = new CountDownLatch(1);
        try {
            Callable<Boolean> task1 = () -> {
                ready.countDown();
                start.await(5, TimeUnit.SECONDS);
                try {
                    patientService.linkWalkInPatient(user1, "user1.conc@gmail.com", dto1);
                    return true;
                } catch (Exception ex) {
                    return false;
                }
            };
            Callable<Boolean> task2 = () -> {
                ready.countDown();
                start.await(5, TimeUnit.SECONDS);
                try {
                    patientService.linkWalkInPatient(user2, "user2.conc@gmail.com", dto1);
                    return true;
                } catch (Exception ex) {
                    return false;
                }
            };

            Future<Boolean> f1 = pool.submit(task1);
            Future<Boolean> f2 = pool.submit(task2);
            assertTrue(ready.await(5, TimeUnit.SECONDS));
            start.countDown();

            int successes = (Boolean.TRUE.equals(f1.get(10, TimeUnit.SECONDS)) ? 1 : 0)
                    + (Boolean.TRUE.equals(f2.get(10, TimeUnit.SECONDS)) ? 1 : 0);
            assertEquals(1, successes, "Exactly one concurrent thread should link the walk-in patient");
        } finally {
            pool.shutdownNow();
            patientRepository.deleteById(walkIn.getId());
            userRepository.deleteAll(userRepository.findAllById(List.of(user1, user2)));
        }
    }

    @Test
    @DisplayName("Login -> stub creation -> walk-in link preserves walk-in UUID and all clinical records")
    void loginStubCreationFollowedByWalkInLinkingPreservesUuidAndHistory() throws Exception {
        Patient walkIn = new Patient();
        walkIn.setUser(null);
        walkIn.setPatientCode("PAT-77500");
        walkIn.setFirstName("Siddharth");
        walkIn.setLastName("Nair");
        walkIn.setPhoneNumber("+91 9822223333");
        walkIn.setDateOfBirth(LocalDate.of(1987, 6, 15));
        walkIn.setGender("Male");
        walkIn.setBloodGroup("B+");
        walkIn.setEmergencyContactPhone("+91 9822220000");
        walkIn = patientRepository.saveAndFlush(walkIn);
        UUID originalWalkInId = walkIn.getId();

        User docUser = userRepository.saveAndFlush(new User(UUID.randomUUID(), "dr.nairhist@medisphere.com", UserRole.DOCTOR, "Elena", "Rostova"));
        Doctor doctor = new Doctor();
        doctor.setUser(docUser);
        doctor.setLicenseNumber("LIC-HIST-01");
        doctor.setSpecialization("Cardiology");
        doctor.setQualification("MD");
        doctor.setConsultationFee(BigDecimal.valueOf(400));
        doctor = doctorRepository.saveAndFlush(doctor);

        Appointment appt = new Appointment();
        appt.setAppointmentNumber("APT-HIST-001");
        appt.setPatient(walkIn);
        appt.setDoctor(doctor);
        appt.setScheduledStartTime(OffsetDateTime.now().plusDays(2));
        appt.setScheduledEndTime(OffsetDateTime.now().plusDays(2).plusMinutes(30));
        appt.setStatus("SCHEDULED");
        appt = appointmentRepository.saveAndFlush(appt);

        Consultation cons = new Consultation();
        cons.setAppointment(appt);
        cons.setPatient(walkIn);
        cons.setDoctor(doctor);
        cons.setChiefComplaint("Chest discomfort");
        cons.setDiagnosis("Mild Angina");
        cons.setStatus("COMPLETED");
        cons = consultationRepository.saveAndFlush(cons);

        Prescription rx = new Prescription();
        rx.setConsultation(cons);
        rx.setPatient(walkIn);
        rx.setDoctor(doctor);
        rx.setMedicationName("Atorvastatin");
        rx.setDosage("20mg");
        rx.setFrequency("Once nightly");
        rx.setDuration("30 days");
        rx.setStatus("ACTIVE");
        prescriptionRepository.saveAndFlush(rx);

        LabReport lab = new LabReport();
        lab.setPatient(walkIn);
        lab.setDoctor(doctor);
        lab.setTestName("Lipid Panel");
        lab.setCategory("Biochemistry");
        lab.setStatus("COMPLETED");
        lab.setSampleStatus("COLLECTED");
        lab.setResultSummary("LDL 95 mg/dL");
        lab.setCompletedAt(OffsetDateTime.now());
        lab.setFinalizedAt(OffsetDateTime.now());
        labReportRepository.saveAndFlush(lab);

        // 1. User logs in via /api/auth/me and visits /api/patient/profile -> untouched stub Patient is created
        UUID loginUserId = UUID.randomUUID();
        var patientJwt = jwt().jwt(j -> j.subject(loginUserId.toString())
                        .claim("email", "siddharth.nair@gmail.com")
                        .claim("email_verified", true))
                .authorities(new SimpleGrantedAuthority("ROLE_PATIENT"));

        mockMvc.perform(get("/api/auth/me").with(patientJwt))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.role").value("PATIENT"));

        mockMvc.perform(get("/api/patient/profile").with(patientJwt))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.patientCode", not("PAT-77500")));

        assertEquals(2, patientRepository.count());

        // 2. Link walk-in record despite existing untouched login stub
        Map<String, Object> linkPayload = Map.of(
                "patientCode", "PAT-77500",
                "lastName", "Nair",
                "phoneNumber", "+91 9822223333",
                "dateOfBirth", "1987-06-15"
        );
        mockMvc.perform(post("/api/patient/link-walkin")
                .with(patientJwt)
                .contentType(MediaType.APPLICATION_JSON)
                .content(objectMapper.writeValueAsString(linkPayload)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.id").value(originalWalkInId.toString()))
                .andExpect(jsonPath("$.data.patientCode").value("PAT-77500"));

        assertEquals(1, patientRepository.count());

        // 3. Prior appointments, medical records, prescriptions, and lab reports are immediately accessible
        mockMvc.perform(get("/api/patient/appointments").with(patientJwt))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data", hasSize(1)))
                .andExpect(jsonPath("$.data[0].appointmentNumber").value("APT-HIST-001"));

        mockMvc.perform(get("/api/patient/records").with(patientJwt))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data", hasSize(1)))
                .andExpect(jsonPath("$.data[0].diagnosis").value("Mild Angina"));

        mockMvc.perform(get("/api/patient/prescriptions").with(patientJwt))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data", hasSize(1)))
                .andExpect(jsonPath("$.data[0].medicationName").value("Atorvastatin"));

        mockMvc.perform(get("/api/patient/dashboard").with(patientJwt))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.availableLabReportsCount").value(1));
    }

    @Test
    @DisplayName("Repeated failed walk-in linking attempts trigger 429 Too Many Requests")
    void walkInLinkingRateLimitedAfterFiveFailedAttempts() throws Exception {
        Patient walkIn = new Patient();
        walkIn.setUser(null);
        walkIn.setPatientCode("PAT-RL-01");
        walkIn.setFirstName("Nina");
        walkIn.setLastName("Roy");
        walkIn.setPhoneNumber("+91 9877776666");
        walkIn.setDateOfBirth(LocalDate.of(1994, 4, 10));
        walkIn.setGender("Female");
        patientRepository.saveAndFlush(walkIn);

        UUID attackerId = UUID.randomUUID();
        var attackerJwt = jwt().jwt(j -> j.subject(attackerId.toString())
                        .claim("email", "bruteforce@gmail.com")
                        .claim("email_verified", true))
                .authorities(new SimpleGrantedAuthority("ROLE_PATIENT"));

        Map<String, Object> badPayload = Map.of(
                "patientCode", "PAT-RL-01",
                "lastName", "Roy",
                "phoneNumber", "+91 9877776666",
                "dateOfBirth", "1990-01-01"
        );

        for (int i = 0; i < WalkInLinkingRateLimiter.MAX_USER_FAILED_ATTEMPTS; i++) {
            mockMvc.perform(post("/api/patient/link-walkin")
                    .with(attackerJwt)
                    .contentType(MediaType.APPLICATION_JSON)
                    .content(objectMapper.writeValueAsString(badPayload)))
                    .andExpect(status().isBadRequest());
        }

        mockMvc.perform(post("/api/patient/link-walkin")
                .with(attackerJwt)
                .contentType(MediaType.APPLICATION_JSON)
                .content(objectMapper.writeValueAsString(badPayload)))
                .andExpect(status().isTooManyRequests());
    }

    @Test
    @DisplayName("Laboratory workflow enforces specimen/report state machine and LabStaffProfileDto validation")
    void laboratoryStateMachineAndProfileValidationEnforced() throws Exception {
        Patient p = new Patient();
        p.setUser(null);
        p.setPatientCode("PAT-LAB-SM1");
        p.setFirstName("Kabir");
        p.setLastName("Sen");
        p.setPhoneNumber("+91 9866665555");
        p.setDateOfBirth(LocalDate.of(1991, 9, 9));
        p.setGender("Male");
        p = patientRepository.saveAndFlush(p);

        User docUser = userRepository.saveAndFlush(new User(UUID.randomUUID(), "dr.sm@medisphere.com", UserRole.DOCTOR, "Ritu", "Kapur"));
        Doctor doc = new Doctor();
        doc.setUser(docUser);
        doc.setLicenseNumber("LIC-SM-001");
        doc.setSpecialization("Pathology");
        doc.setQualification("MD");
        doc.setConsultationFee(BigDecimal.valueOf(300));
        doc = doctorRepository.saveAndFlush(doc);

        var labJwt = jwt().authorities(new SimpleGrantedAuthority("ROLE_LABORATORY_STAFF"));

        // Blank department on LabStaffProfileDto -> 400 Validation Error
        mockMvc.perform(put("/api/laboratory/profile")
                .with(labJwt)
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"department\":\"\"}"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.error").value("Validation Error"))
                .andExpect(jsonPath("$.details", hasItem(containsString("department:"))));

        String createRes = mockMvc.perform(post("/api/laboratory/requests")
                .with(labJwt)
                .contentType(MediaType.APPLICATION_JSON)
                .content(objectMapper.writeValueAsString(Map.of(
                        "patientId", p.getId().toString(),
                        "doctorId", doc.getId().toString(),
                        "testName", "Serum Electrolytes"))))
                .andExpect(status().isOk())
                .andReturn().getResponse().getContentAsString();
        String reportId = objectMapper.readTree(createRes).path("data").path("id").asText();

        // Cannot start analysis, enter results, or finalize before sample is collected
        mockMvc.perform(post("/api/laboratory/tests/" + reportId + "/start").with(labJwt))
                .andExpect(status().isConflict());
        mockMvc.perform(patch("/api/laboratory/tests/" + reportId + "/results")
                .with(labJwt)
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"resultSummary\":\"Na 140 mmol/L\",\"finalizeReport\":true}"))
                .andExpect(status().isConflict());
        mockMvc.perform(post("/api/laboratory/reports/" + reportId + "/finalize")
                .with(labJwt)
                .param("finalizedBy", "Tech"))
                .andExpect(status().isConflict());

        // Collect sample -> finalizeReport still fails while resultSummary is blank
        mockMvc.perform(post("/api/laboratory/samples/" + reportId + "/collect")
                .with(labJwt)
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"sampleBarcode\":\"BAR-SM-1\",\"specimenType\":\"Blood (SST / Gold Top)\"}"))
                .andExpect(status().isOk());

        mockMvc.perform(post("/api/laboratory/reports/" + reportId + "/finalize")
                .with(labJwt)
                .param("finalizedBy", "Tech"))
                .andExpect(status().isConflict());

        // Start analysis & save finalized result -> rejecting completed report fails
        mockMvc.perform(post("/api/laboratory/tests/" + reportId + "/start").with(labJwt))
                .andExpect(status().isOk());
        mockMvc.perform(patch("/api/laboratory/tests/" + reportId + "/results")
                .with(labJwt)
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"resultSummary\":\"Na 140 mmol/L, K 4.1 mmol/L\",\"finalizeReport\":true}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.status").value("COMPLETED"));

        mockMvc.perform(post("/api/laboratory/samples/" + reportId + "/reject")
                .with(labJwt)
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"reason\":\"HEMOLYZED\"}"))
                .andExpect(status().isConflict());

        // Order #2 rejected -> subsequent collectSample blocked
        String order2Res = mockMvc.perform(post("/api/laboratory/requests")
                .with(labJwt)
                .contentType(MediaType.APPLICATION_JSON)
                .content(objectMapper.writeValueAsString(Map.of(
                        "patientId", p.getId().toString(),
                        "doctorId", doc.getId().toString(),
                        "testName", "Troponin-I"))))
                .andExpect(status().isOk())
                .andReturn().getResponse().getContentAsString();
        String report2Id = objectMapper.readTree(order2Res).path("data").path("id").asText();

        mockMvc.perform(post("/api/laboratory/samples/" + report2Id + "/reject")
                .with(labJwt)
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"reason\":\"INSUFFICIENT_VOLUME\"}"))
                .andExpect(status().isOk());

        mockMvc.perform(post("/api/laboratory/samples/" + report2Id + "/collect")
                .with(labJwt)
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"sampleBarcode\":\"BAR-REJ-1\",\"specimenType\":\"Blood (SST / Gold Top)\"}"))
                .andExpect(status().isConflict());
    }
}
