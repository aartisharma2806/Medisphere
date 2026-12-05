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
import java.time.ZoneOffset;
import java.util.UUID;

import static org.hamcrest.Matchers.*;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.jwt;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

/**
 * Full-stack Cross-Dashboard Integration Tests against real H2 PostgreSQL-mode database,
 * verifying end-to-end persistence and synchronization across:
 * 1. Patient Portal Controller & Service (appointments, rescheduling, cancellation, doctor directory)
 * 2. Receptionist Desk Controller & Service (appointments list, availability slots, queue)
 * 3. Doctor Workspace Controller & Service (appointments, daily schedule, dashboard KPI counts)
 * 4. Strict Patient isolation, RBAC enforcement, and PII exclusion
 */
@SpringBootTest
@AutoConfigureMockMvc
@Transactional
@TestPropertySource(properties = {
    "spring.datasource.url=jdbc:h2:mem:medisphere_phase4_it;DB_CLOSE_DELAY=-1;MODE=PostgreSQL",
    "spring.datasource.username=sa",
    "spring.datasource.password=",
    "spring.jpa.database-platform=org.hibernate.dialect.H2Dialect",
    "spring.jpa.hibernate.ddl-auto=create-drop",
    "supabase.project.url=https://placeholder.supabase.co",
    "supabase.jwt.secret=mocksecretmocksecretmocksecretmocksecret32bytes",
    "spring.security.oauth2.resourceserver.jwt.jwk-set-uri=https://placeholder.supabase.co/auth/v1/.well-known/jwks.json"
})
class PatientPortalCrossDashboardIntegrationTests {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @Autowired
    private UserRepository userRepository;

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

    private UUID patientAUserId;
    private UUID patientBUserId;
    private UUID doctorUserId;
    private UUID receptionistUserId;

    private Patient patientA;
    private Patient patientB;
    private Doctor doctor;
    private Appointment patientAScheduledAppt;
    private Appointment patientACompletedAppt;
    private Appointment patientBScheduledAppt;
    private LocalDate futureDate;

    @BeforeEach
    void setUp() {
        prescriptionRepository.deleteAll();
        consultationRepository.deleteAll();
        appointmentRepository.deleteAll();
        patientRepository.deleteAll();
        doctorRepository.deleteAll();
        userRepository.deleteAll();

        patientAUserId = UUID.randomUUID();
        patientBUserId = UUID.randomUUID();
        doctorUserId = UUID.randomUUID();
        receptionistUserId = UUID.randomUUID();

        User userA = new User(patientAUserId, "alice.patient@medisphere.org", UserRole.PATIENT, "Alice", "Morgan");
        userA.setPhoneNumber("+1-555-0101");
        userA = userRepository.save(userA);

        User userB = new User(patientBUserId, "bob.patient@medisphere.org", UserRole.PATIENT, "Bob", "Carter");
        userB.setPhoneNumber("+1-555-0202");
        userB = userRepository.save(userB);

        User docUser = new User(doctorUserId, "private.doctor.email@medisphere.org", UserRole.DOCTOR, "Elena", "Vance");
        docUser.setPhoneNumber("+1-555-9999");
        docUser = userRepository.save(docUser);

        User recUser = new User(receptionistUserId, "reception@medisphere.org", UserRole.RECEPTIONIST, "Nina", "Patel");
        userRepository.save(recUser);

        doctor = new Doctor();
        doctor.setUser(docUser);
        doctor.setLicenseNumber("DOC-CONFIDENTIAL-101");
        doctor.setSpecialization("Cardiology");
        doctor.setQualification("MBBS, MD (Cardiology)");
        doctor.setConsultationFee(BigDecimal.valueOf(150.00));
        doctor.setIsAvailable(true);
        doctor.setBiography("Attending Heart Specialist");
        doctor = doctorRepository.save(doctor);

        patientA = new Patient();
        patientA.setUser(userA);
        patientA.setPatientCode("PAT-10001");
        patientA.setDateOfBirth(LocalDate.of(1992, 6, 15));
        patientA.setGender("Female");
        patientA.setBloodGroup("O+");
        patientA.setEmergencyContactPhone("+1-555-8888");
        patientA = patientRepository.save(patientA);

        patientB = new Patient();
        patientB.setUser(userB);
        patientB.setPatientCode("PAT-10002");
        patientB.setDateOfBirth(LocalDate.of(1988, 3, 20));
        patientB.setGender("Male");
        patientB = patientRepository.save(patientB);

        futureDate = LocalDate.now(ZoneOffset.UTC).plusDays(2);

        patientAScheduledAppt = new Appointment();
        patientAScheduledAppt.setAppointmentNumber("APT-80001");
        patientAScheduledAppt.setPatient(patientA);
        patientAScheduledAppt.setDoctor(doctor);
        patientAScheduledAppt.setScheduledStartTime(futureDate.atTime(10, 0).atOffset(ZoneOffset.UTC));
        patientAScheduledAppt.setScheduledEndTime(futureDate.atTime(10, 30).atOffset(ZoneOffset.UTC));
        patientAScheduledAppt.setStatus("SCHEDULED");
        patientAScheduledAppt.setReasonForVisit("Chest tightness evaluation");
        patientAScheduledAppt = appointmentRepository.save(patientAScheduledAppt);

        patientACompletedAppt = new Appointment();
        patientACompletedAppt.setAppointmentNumber("APT-80002");
        patientACompletedAppt.setPatient(patientA);
        patientACompletedAppt.setDoctor(doctor);
        patientACompletedAppt.setScheduledStartTime(LocalDate.now(ZoneOffset.UTC).minusDays(5).atTime(11, 0).atOffset(ZoneOffset.UTC));
        patientACompletedAppt.setScheduledEndTime(LocalDate.now(ZoneOffset.UTC).minusDays(5).atTime(11, 30).atOffset(ZoneOffset.UTC));
        patientACompletedAppt.setStatus("COMPLETED");
        patientACompletedAppt.setReasonForVisit("Initial ECG Check");
        patientACompletedAppt = appointmentRepository.save(patientACompletedAppt);

        patientBScheduledAppt = new Appointment();
        patientBScheduledAppt.setAppointmentNumber("APT-80003");
        patientBScheduledAppt.setPatient(patientB);
        patientBScheduledAppt.setDoctor(doctor);
        patientBScheduledAppt.setScheduledStartTime(futureDate.atTime(14, 0).atOffset(ZoneOffset.UTC));
        patientBScheduledAppt.setScheduledEndTime(futureDate.atTime(14, 30).atOffset(ZoneOffset.UTC));
        patientBScheduledAppt.setStatus("SCHEDULED");
        patientBScheduledAppt.setReasonForVisit("Confidential Patient B Visit");
        patientBScheduledAppt = appointmentRepository.save(patientBScheduledAppt);
    }

    @Test
    @DisplayName("Cross-Dashboard Reschedule: Receptionist and Doctor reflect rescheduled date/time while preventing conflicts")
    void rescheduleSynchronizesWithReceptionistAndDoctorDashboards() throws Exception {
        LocalDate rescheduledDate = futureDate.plusDays(1);
        String payload = objectMapper.writeValueAsString(
                new com.medisphere.dto.PatientRescheduleAppointmentDto(rescheduledDate, "11:00 AM", "Prefer next day morning"));

        // 1. Patient A reschedules APT-80001 from futureDate 10:00 AM -> rescheduledDate 11:00 AM
        mockMvc.perform(put("/api/patient/appointments/" + patientAScheduledAppt.getId() + "/reschedule")
                .with(jwt().jwt(jwt -> jwt.subject(patientAUserId.toString()).claim("email", "alice.patient@medisphere.org"))
                        .authorities(new SimpleGrantedAuthority("ROLE_PATIENT")))
                .contentType(MediaType.APPLICATION_JSON)
                .content(payload)
                .accept(MediaType.APPLICATION_JSON))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.success").value(true))
                .andExpect(jsonPath("$.data.appointmentNumber").value("APT-80001"))
                .andExpect(jsonPath("$.data.status").value("SCHEDULED"))
                .andExpect(jsonPath("$.data.scheduledStartTime", startsWith(rescheduledDate.toString() + "T11:00")));

        // 2. Receptionist workspace sees APT-80001 on rescheduledDate and updated doctor availability
        mockMvc.perform(get("/api/receptionist/appointments")
                .param("date", rescheduledDate.toString())
                .with(jwt().jwt(jwt -> jwt.subject(receptionistUserId.toString()))
                        .authorities(new SimpleGrantedAuthority("ROLE_RECEPTIONIST")))
                .accept(MediaType.APPLICATION_JSON))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data[*].appointmentNumber", hasItem("APT-80001")));

        mockMvc.perform(get("/api/receptionist/doctors/availability")
                .param("date", rescheduledDate.toString())
                .with(jwt().jwt(jwt -> jwt.subject(receptionistUserId.toString()))
                        .authorities(new SimpleGrantedAuthority("ROLE_RECEPTIONIST")))
                .accept(MediaType.APPLICATION_JSON))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data[0].availableSlots", not(hasItem("11:00 AM"))));

        // 3. Doctor workspace sees APT-80001 updated in Doctor schedule & appointments
        mockMvc.perform(get("/api/doctor/schedule")
                .param("date", rescheduledDate.toString())
                .with(jwt().jwt(jwt -> jwt.subject(doctorUserId.toString()))
                        .authorities(new SimpleGrantedAuthority("ROLE_DOCTOR")))
                .accept(MediaType.APPLICATION_JSON))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.bookedAppointments[*].appointmentNumber", hasItem("APT-80001")))
                .andExpect(jsonPath("$.data.openSlotTimes", not(hasItem("11:00 AM"))));

        mockMvc.perform(get("/api/doctor/schedule")
                .param("date", futureDate.toString())
                .with(jwt().jwt(jwt -> jwt.subject(doctorUserId.toString()))
                        .authorities(new SimpleGrantedAuthority("ROLE_DOCTOR")))
                .accept(MediaType.APPLICATION_JSON))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.openSlotTimes", hasItem("10:00 AM")));
    }

    @Test
    @DisplayName("Cross-Dashboard Cancellation: Receptionist and Doctor see CANCELLED status, reopened slot, and exclusion from active schedule")
    void cancelSynchronizesAcrossPortalsAndReleasesSlot() throws Exception {
        String cancelBody = "{\"reason\":\"Travelling out of city\"}";

        // 1. Patient A cancels APT-80001 (futureDate 10:00 AM)
        mockMvc.perform(put("/api/patient/appointments/" + patientAScheduledAppt.getId() + "/cancel")
                .with(jwt().jwt(jwt -> jwt.subject(patientAUserId.toString()).claim("email", "alice.patient@medisphere.org"))
                        .authorities(new SimpleGrantedAuthority("ROLE_PATIENT")))
                .contentType(MediaType.APPLICATION_JSON)
                .content(cancelBody)
                .accept(MediaType.APPLICATION_JSON))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.status").value("CANCELLED"))
                .andExpect(jsonPath("$.data.reasonForVisit", containsString("Travelling out of city")));

        // 2. Slot 10:00 AM on futureDate is immediately released in Patient slot discovery
        mockMvc.perform(get("/api/patient/doctors/" + doctor.getId() + "/slots")
                .param("date", futureDate.toString())
                .with(jwt().jwt(jwt -> jwt.subject(patientBUserId.toString()))
                        .authorities(new SimpleGrantedAuthority("ROLE_PATIENT")))
                .accept(MediaType.APPLICATION_JSON))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.availableSlots", hasItem("10:00 AM")));

        // 3. Receptionist sees CANCELLED status and released availability slot, and active queue excludes it
        mockMvc.perform(get("/api/receptionist/appointments/" + patientAScheduledAppt.getId())
                .with(jwt().jwt(jwt -> jwt.subject(receptionistUserId.toString()))
                        .authorities(new SimpleGrantedAuthority("ROLE_RECEPTIONIST")))
                .accept(MediaType.APPLICATION_JSON))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.status").value("CANCELLED"));

        mockMvc.perform(get("/api/receptionist/queue")
                .param("filter", "ACTIVE")
                .with(jwt().jwt(jwt -> jwt.subject(receptionistUserId.toString()))
                        .authorities(new SimpleGrantedAuthority("ROLE_RECEPTIONIST")))
                .accept(MediaType.APPLICATION_JSON))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data[*].appointmentNumber", not(hasItem("APT-80001"))));

        // 4. Doctor schedule does NOT list cancelled appointment as active booked slot and opens 10:00 AM
        mockMvc.perform(get("/api/doctor/schedule")
                .param("date", futureDate.toString())
                .with(jwt().jwt(jwt -> jwt.subject(doctorUserId.toString()))
                        .authorities(new SimpleGrantedAuthority("ROLE_DOCTOR")))
                .accept(MediaType.APPLICATION_JSON))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.bookedAppointments[*].appointmentNumber", not(hasItem("APT-80001"))))
                .andExpect(jsonPath("$.data.openSlotTimes", hasItem("10:00 AM")));
    }

    @Test
    @DisplayName("Patient Security & Privacy: blocks IDOR appointment access/mutations and protects doctor/patient confidentiality")
    void enforcesOwnershipPrivacyAndRbacAcrossEndpoints() throws Exception {
        // 1. Patient A cannot view, reschedule, or cancel Patient B's appointment -> 403 Forbidden
        mockMvc.perform(get("/api/patient/appointments/" + patientBScheduledAppt.getId())
                .with(jwt().jwt(jwt -> jwt.subject(patientAUserId.toString()))
                        .authorities(new SimpleGrantedAuthority("ROLE_PATIENT"))))
                .andExpect(status().isForbidden());

        mockMvc.perform(put("/api/patient/appointments/" + patientBScheduledAppt.getId() + "/cancel")
                .with(jwt().jwt(jwt -> jwt.subject(patientAUserId.toString()))
                        .authorities(new SimpleGrantedAuthority("ROLE_PATIENT"))))
                .andExpect(status().isForbidden());

        // 2. Completed appointment cannot be rescheduled or cancelled -> 409 Conflict
        String movePayload = objectMapper.writeValueAsString(
                new com.medisphere.dto.PatientRescheduleAppointmentDto(futureDate.plusDays(2), "09:30 AM", null));
        mockMvc.perform(put("/api/patient/appointments/" + patientACompletedAppt.getId() + "/reschedule")
                .with(jwt().jwt(jwt -> jwt.subject(patientAUserId.toString()))
                        .authorities(new SimpleGrantedAuthority("ROLE_PATIENT")))
                .contentType(MediaType.APPLICATION_JSON)
                .content(movePayload))
                .andExpect(status().isConflict());

        mockMvc.perform(put("/api/patient/appointments/" + patientACompletedAppt.getId() + "/cancel")
                .with(jwt().jwt(jwt -> jwt.subject(patientAUserId.toString()))
                        .authorities(new SimpleGrantedAuthority("ROLE_PATIENT"))))
                .andExpect(status().isConflict());

        // 3. Doctor directory and details never expose doctor email, phoneNumber, licenseNumber, or Patient B's visit
        mockMvc.perform(get("/api/patient/doctors/" + doctor.getId())
                .with(jwt().jwt(jwt -> jwt.subject(patientAUserId.toString()))
                        .authorities(new SimpleGrantedAuthority("ROLE_PATIENT")))
                .accept(MediaType.APPLICATION_JSON))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.fullName").value("Dr. Elena Vance"))
                .andExpect(jsonPath("$.data.patientAppointmentsWithDoctor[*].appointmentNumber", hasItem("APT-80001")))
                .andExpect(jsonPath("$.data.patientAppointmentsWithDoctor[*].appointmentNumber", not(hasItem("APT-80003"))))
                .andExpect(content().string(not(containsString("private.doctor.email@medisphere.org"))))
                .andExpect(content().string(not(containsString("+1-555-9999"))))
                .andExpect(content().string(not(containsString("DOC-CONFIDENTIAL-101"))))
                .andExpect(content().string(not(containsString("Confidential Patient B Visit"))));

        // 4. Non-PATIENT roles (DOCTOR, RECEPTIONIST) are strictly forbidden from /api/patient/**
        mockMvc.perform(get("/api/patient/doctors/" + doctor.getId())
                .with(jwt().jwt(jwt -> jwt.subject(doctorUserId.toString()))
                        .authorities(new SimpleGrantedAuthority("ROLE_DOCTOR"))))
                .andExpect(status().isForbidden());

        // 5. Unauthenticated request returns 401 Unauthorized
        mockMvc.perform(get("/api/patient/appointments"))
                .andExpect(status().isUnauthorized());
    }

    @Test
    @DisplayName("Doctor Directory & Profile: filters by specialization, availability, search query, and returns 404 for unknown ID")
    void doctorDirectoryFiltersAndUnknownDoctorHandledCleanly() throws Exception {
        UUID unavailableDocUserId = UUID.randomUUID();
        User neuroUser = new User(unavailableDocUserId, "vikram.private@medisphere.org", UserRole.DOCTOR, "Vikram", "Rao");
        neuroUser.setPhoneNumber("+1-555-7777");
        neuroUser = userRepository.save(neuroUser);

        Doctor neuroDoc = new Doctor();
        neuroDoc.setUser(neuroUser);
        neuroDoc.setLicenseNumber("SECRET-NEURO-777");
        neuroDoc.setSpecialization("Neurology");
        neuroDoc.setQualification("DM Neurology");
        neuroDoc.setConsultationFee(BigDecimal.valueOf(200.00));
        neuroDoc.setIsAvailable(false);
        doctorRepository.save(neuroDoc);

        mockMvc.perform(get("/api/patient/doctors")
                .param("specialization", "Cardiology")
                .param("available", "true")
                .param("search", "Elena")
                .with(jwt().jwt(jwt -> jwt.subject(patientAUserId.toString()))
                        .authorities(new SimpleGrantedAuthority("ROLE_PATIENT")))
                .accept(MediaType.APPLICATION_JSON))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data", hasSize(1)))
                .andExpect(jsonPath("$.data[0].fullName").value("Dr. Elena Vance"))
                .andExpect(jsonPath("$.data[0].qualification").value("MBBS, MD (Cardiology)"))
                .andExpect(jsonPath("$.data[0].consultationFee").value(150.0))
                .andExpect(content().string(not(containsString("private.doctor.email@medisphere.org"))));

        mockMvc.perform(get("/api/patient/doctors")
                .param("available", "false")
                .with(jwt().jwt(jwt -> jwt.subject(patientAUserId.toString()))
                        .authorities(new SimpleGrantedAuthority("ROLE_PATIENT")))
                .accept(MediaType.APPLICATION_JSON))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data", hasSize(1)))
                .andExpect(jsonPath("$.data[0].fullName").value("Dr. Vikram Rao"))
                .andExpect(jsonPath("$.data[0].isAvailable").value(false));

        mockMvc.perform(get("/api/patient/doctors/" + UUID.randomUUID())
                .with(jwt().jwt(jwt -> jwt.subject(patientAUserId.toString()))
                        .authorities(new SimpleGrantedAuthority("ROLE_PATIENT"))))
                .andExpect(status().isNotFound());
    }

    @Test
    @DisplayName("Cross-Dashboard Booking & Status Transition Sync: patient booking appears across portals and CHECKED_IN blocks edits")
    void crossDashboardBookingAndStatusTransitionGuard() throws Exception {
        LocalDate bookDate = futureDate.plusDays(4);
        String bookingPayload = objectMapper.writeValueAsString(
                new com.medisphere.dto.PatientBookAppointmentRequestDto(doctor.getId(), bookDate, "03:30 PM", "Palpitations review"));

        String bookingResponse = mockMvc.perform(post("/api/patient/appointments/book")
                .with(jwt().jwt(jwt -> jwt.subject(patientAUserId.toString()))
                        .authorities(new SimpleGrantedAuthority("ROLE_PATIENT")))
                .contentType(MediaType.APPLICATION_JSON)
                .content(bookingPayload)
                .accept(MediaType.APPLICATION_JSON))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.status").value("SCHEDULED"))
                .andReturn()
                .getResponse()
                .getContentAsString();

        String newApptId = objectMapper.readTree(bookingResponse).path("data").path("id").asText();
        String newApptNumber = objectMapper.readTree(bookingResponse).path("data").path("appointmentNumber").asText();

        // Receptionist & Doctor schedules immediately reflect the new booking and block 03:30 PM
        mockMvc.perform(get("/api/receptionist/appointments")
                .param("date", bookDate.toString())
                .with(jwt().jwt(jwt -> jwt.subject(receptionistUserId.toString()))
                        .authorities(new SimpleGrantedAuthority("ROLE_RECEPTIONIST"))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data[*].appointmentNumber", hasItem(newApptNumber)));

        mockMvc.perform(get("/api/doctor/schedule")
                .param("date", bookDate.toString())
                .with(jwt().jwt(jwt -> jwt.subject(doctorUserId.toString()))
                        .authorities(new SimpleGrantedAuthority("ROLE_DOCTOR"))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.bookedAppointments[*].appointmentNumber", hasItem(newApptNumber)))
                .andExpect(jsonPath("$.data.openSlotTimes", not(hasItem("03:30 PM"))));

        // Patient B cannot reschedule Patient A's appointment -> 403 Forbidden
        String movePayload = objectMapper.writeValueAsString(
                new com.medisphere.dto.PatientRescheduleAppointmentDto(bookDate, "04:00 PM", "Hijack attempt"));
        mockMvc.perform(put("/api/patient/appointments/" + newApptId + "/reschedule")
                .with(jwt().jwt(jwt -> jwt.subject(patientBUserId.toString()))
                        .authorities(new SimpleGrantedAuthority("ROLE_PATIENT")))
                .contentType(MediaType.APPLICATION_JSON)
                .content(movePayload))
                .andExpect(status().isForbidden());

        // Receptionist transitions appointment to CHECKED_IN -> Patient A can no longer cancel or reschedule online (409 Conflict)
        mockMvc.perform(put("/api/receptionist/appointments/" + newApptId + "/status")
                .with(jwt().jwt(jwt -> jwt.subject(receptionistUserId.toString()))
                        .authorities(new SimpleGrantedAuthority("ROLE_RECEPTIONIST")))
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"status\":\"CHECKED_IN\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.status").value("CHECKED_IN"));

        mockMvc.perform(put("/api/patient/appointments/" + newApptId + "/reschedule")
                .with(jwt().jwt(jwt -> jwt.subject(patientAUserId.toString()))
                        .authorities(new SimpleGrantedAuthority("ROLE_PATIENT")))
                .contentType(MediaType.APPLICATION_JSON)
                .content(movePayload))
                .andExpect(status().isConflict());

        mockMvc.perform(put("/api/patient/appointments/" + newApptId + "/cancel")
                .with(jwt().jwt(jwt -> jwt.subject(patientAUserId.toString()))
                        .authorities(new SimpleGrantedAuthority("ROLE_PATIENT")))
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"reason\":\"Late cancel attempt\"}"))
                .andExpect(status().isConflict());
    }

    @Test
    @DisplayName("Doctor-to-Patient Sync: consultation & prescription saved by Doctor appear in owner's portal cleanly while isolating internal notes and other patients")
    void doctorConsultationAndPrescriptionSynchronizeToOwnerPatientPortal() throws Exception {
        // 1. Doctor records consultation for Patient A (including internal doctor-only clinicalNotes)
        com.medisphere.dto.ConsultationRequestDto consultReq = new com.medisphere.dto.ConsultationRequestDto();
        consultReq.setAppointmentId(patientAScheduledAppt.getId());
        consultReq.setPatientId(patientA.getId());
        consultReq.setChiefComplaint("Recurring exertional chest tightness");
        consultReq.setSymptoms("BP 138/86, mild shortness of breath");
        consultReq.setDiagnosis("Stable Angina Evaluation");
        consultReq.setClinicalNotes("INTERNAL-MD-ONLY: Confidential differential query; monitor stress test");
        consultReq.setTreatmentPlan("Daily aspirin 75mg, lipid panel, low-sodium diet");
        consultReq.setFollowUpInstructions("Follow up in Cardiology OPD in 2 weeks");
        consultReq.setStatus("COMPLETED");

        String consultRespJson = mockMvc.perform(post("/api/doctor/consultations")
                .with(jwt().jwt(jwt -> jwt.subject(doctorUserId.toString()))
                        .authorities(new SimpleGrantedAuthority("ROLE_DOCTOR")))
                .contentType(MediaType.APPLICATION_JSON)
                .content(objectMapper.writeValueAsString(consultReq))
                .accept(MediaType.APPLICATION_JSON))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.success").value(true))
                .andReturn()
                .getResponse()
                .getContentAsString();

        String consultAId = objectMapper.readTree(consultRespJson).path("data").path("id").asText();

        // 2. Doctor issues digital prescription linked to Patient A's consultation
        com.medisphere.dto.PrescriptionRequestDto rxReq = new com.medisphere.dto.PrescriptionRequestDto();
        rxReq.setConsultationId(UUID.fromString(consultAId));
        rxReq.setPatientId(patientA.getId());
        rxReq.setMedicationName("Atorvastatin");
        rxReq.setDosage("20 mg");
        rxReq.setFrequency("Once nightly");
        rxReq.setDuration("30 days");
        rxReq.setInstructions("Take after dinner");

        String rxRespJson = mockMvc.perform(post("/api/doctor/prescriptions")
                .with(jwt().jwt(jwt -> jwt.subject(doctorUserId.toString()))
                        .authorities(new SimpleGrantedAuthority("ROLE_DOCTOR")))
                .contentType(MediaType.APPLICATION_JSON)
                .content(objectMapper.writeValueAsString(rxReq))
                .accept(MediaType.APPLICATION_JSON))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.medicationName").value("Atorvastatin"))
                .andReturn()
                .getResponse()
                .getContentAsString();

        String rxAId = objectMapper.readTree(rxRespJson).path("data").path("id").asText();

        // 3. Doctor also records a confidential consultation & prescription for Patient B
        com.medisphere.dto.ConsultationRequestDto consultBReq = new com.medisphere.dto.ConsultationRequestDto();
        consultBReq.setPatientId(patientB.getId());
        consultBReq.setDiagnosis("Patient B Confidential Arrhythmia");
        consultBReq.setTreatmentPlan("Holter monitoring");
        consultBReq.setStatus("COMPLETED");

        String consultBRespJson = mockMvc.perform(post("/api/doctor/consultations")
                .with(jwt().jwt(jwt -> jwt.subject(doctorUserId.toString()))
                        .authorities(new SimpleGrantedAuthority("ROLE_DOCTOR")))
                .contentType(MediaType.APPLICATION_JSON)
                .content(objectMapper.writeValueAsString(consultBReq)))
                .andExpect(status().isOk())
                .andReturn()
                .getResponse()
                .getContentAsString();
        String consultBId = objectMapper.readTree(consultBRespJson).path("data").path("id").asText();

        com.medisphere.dto.PrescriptionRequestDto rxBReq = new com.medisphere.dto.PrescriptionRequestDto();
        rxBReq.setPatientId(patientB.getId());
        rxBReq.setMedicationName("PatientBOnlyMed");
        rxBReq.setDosage("10 mg");
        String rxBRespJson = mockMvc.perform(post("/api/doctor/prescriptions")
                .with(jwt().jwt(jwt -> jwt.subject(doctorUserId.toString()))
                        .authorities(new SimpleGrantedAuthority("ROLE_DOCTOR")))
                .contentType(MediaType.APPLICATION_JSON)
                .content(objectMapper.writeValueAsString(rxBReq)))
                .andExpect(status().isOk())
                .andReturn()
                .getResponse()
                .getContentAsString();
        String rxBId = objectMapper.readTree(rxBRespJson).path("data").path("id").asText();

        // 4. Patient A retrieves Medical Records & sees ONLY Patient A's permitted summary (no internal notes, no Patient B)
        mockMvc.perform(get("/api/patient/records")
                .with(jwt().jwt(jwt -> jwt.subject(patientAUserId.toString()))
                        .authorities(new SimpleGrantedAuthority("ROLE_PATIENT")))
                .accept(MediaType.APPLICATION_JSON))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data", hasSize(1)))
                .andExpect(jsonPath("$.data[0].id").value(consultAId))
                .andExpect(jsonPath("$.data[0].diagnosis").value("Stable Angina Evaluation"))
                .andExpect(jsonPath("$.data[0].doctorName").value("Dr. Elena Vance"))
                .andExpect(jsonPath("$.data[0].doctorSpecialization").value("Cardiology"))
                .andExpect(jsonPath("$.data[0].followUpInstructions").value("Follow up in Cardiology OPD in 2 weeks"))
                .andExpect(content().string(not(containsString("INTERNAL-MD-ONLY"))))
                .andExpect(content().string(not(containsString("Patient B Confidential Arrhythmia"))))
                .andExpect(content().string(not(containsString("private.doctor.email@medisphere.org"))));

        mockMvc.perform(get("/api/patient/records/" + consultAId)
                .with(jwt().jwt(jwt -> jwt.subject(patientAUserId.toString()))
                        .authorities(new SimpleGrantedAuthority("ROLE_PATIENT")))
                .accept(MediaType.APPLICATION_JSON))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.treatmentPlan").value("Daily aspirin 75mg, lipid panel, low-sodium diet"))
                .andExpect(content().string(not(containsString("INTERNAL-MD-ONLY"))));

        // 5. Patient A retrieves Prescriptions & sees ONLY Patient A's issued prescription across refreshes
        mockMvc.perform(get("/api/patient/prescriptions")
                .with(jwt().jwt(jwt -> jwt.subject(patientAUserId.toString()))
                        .authorities(new SimpleGrantedAuthority("ROLE_PATIENT")))
                .accept(MediaType.APPLICATION_JSON))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data", hasSize(1)))
                .andExpect(jsonPath("$.data[0].id").value(rxAId))
                .andExpect(jsonPath("$.data[0].medicationName").value("Atorvastatin"))
                .andExpect(jsonPath("$.data[0].dosage").value("20 mg"))
                .andExpect(jsonPath("$.data[0].frequency").value("Once nightly"))
                .andExpect(jsonPath("$.data[0].duration").value("30 days"))
                .andExpect(jsonPath("$.data[0].instructions").value("Take after dinner"))
                .andExpect(jsonPath("$.data[0].status").value("ACTIVE"))
                .andExpect(content().string(not(containsString("PatientBOnlyMed"))));

        mockMvc.perform(get("/api/patient/prescriptions/" + rxAId)
                .with(jwt().jwt(jwt -> jwt.subject(patientAUserId.toString()))
                        .authorities(new SimpleGrantedAuthority("ROLE_PATIENT"))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.diagnosis").value("Stable Angina Evaluation"));

        // 6. IDOR & Read-Only Enforcement across Patients A and B
        mockMvc.perform(get("/api/patient/records/" + consultBId)
                .with(jwt().jwt(jwt -> jwt.subject(patientAUserId.toString()))
                        .authorities(new SimpleGrantedAuthority("ROLE_PATIENT"))))
                .andExpect(status().isForbidden());

        mockMvc.perform(get("/api/patient/prescriptions/" + rxBId)
                .with(jwt().jwt(jwt -> jwt.subject(patientAUserId.toString()))
                        .authorities(new SimpleGrantedAuthority("ROLE_PATIENT"))))
                .andExpect(status().isForbidden());

        mockMvc.perform(put("/api/patient/records/" + consultAId)
                .with(jwt().jwt(jwt -> jwt.subject(patientAUserId.toString()))
                        .authorities(new SimpleGrantedAuthority("ROLE_PATIENT")))
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"diagnosis\":\"Tampered Diagnosis\"}"))
                .andExpect(status().isMethodNotAllowed());
    }
}

