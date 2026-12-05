package com.medisphere.config;

import com.medisphere.entity.*;
import com.medisphere.repository.*;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.context.event.ApplicationReadyEvent;
import org.springframework.context.event.EventListener;
import org.springframework.stereotype.Component;
import org.springframework.transaction.PlatformTransactionManager;
import org.springframework.transaction.TransactionDefinition;
import org.springframework.transaction.support.TransactionTemplate;

import java.math.BigDecimal;
import java.nio.charset.StandardCharsets;
import java.time.LocalDate;
import java.time.OffsetDateTime;
import java.time.ZoneOffset;
import java.util.Optional;
import java.util.Set;
import java.util.UUID;

/**
 * Seeds isolated local demo data ONLY when Spring Boot falls back to the ephemeral
 * in-memory H2 database (`jdbc:h2:mem:medispheredb`). Never runs against PostgreSQL
 * or isolated @SpringBootTest datasources.
 */
@Component
public class LocalH2DemoDataInitializer {

    private static final Logger log = LoggerFactory.getLogger(LocalH2DemoDataInitializer.class);

    public static final String DEMO_RECEPTIONIST_EMAIL = "aarti@medisphere.com";
    public static final String DEMO_DOCTOR_EMAIL = "priya.mehta.doctor@medisphere.com";
    public static final String DEMO_DOCTOR_ALT_EMAIL = "rahul.verma.doctor@medisphere.com";
    public static final String DEMO_LAB_EMAIL = "kiran.patel.laboratory@medisphere.com";
    public static final String DEMO_PATIENT_EMAIL = "arjun.demo@gmail.com";

    private static final Set<String> REBINDABLE_DEMO_EMAILS = Set.of(
            DEMO_RECEPTIONIST_EMAIL,
            DEMO_DOCTOR_EMAIL,
            DEMO_LAB_EMAIL,
            DEMO_PATIENT_EMAIL
    );

    private final DataSourceConfig dataSourceConfig;
    private final UserRepository userRepository;
    private final StaffRepository staffRepository;
    private final DoctorRepository doctorRepository;
    private final PatientRepository patientRepository;
    private final AppointmentRepository appointmentRepository;
    private final ConsultationRepository consultationRepository;
    private final PrescriptionRepository prescriptionRepository;
    private final LabReportRepository labReportRepository;
    private final TransactionTemplate requiresNewTx;
    private final Object rebindLock = new Object();

    @Value("${medisphere.demo.h2-seed.enabled:true}")
    private boolean demoSeedEnabled = true;

    public LocalH2DemoDataInitializer(
            DataSourceConfig dataSourceConfig,
            UserRepository userRepository,
            StaffRepository staffRepository,
            DoctorRepository doctorRepository,
            PatientRepository patientRepository,
            AppointmentRepository appointmentRepository,
            ConsultationRepository consultationRepository,
            PrescriptionRepository prescriptionRepository,
            LabReportRepository labReportRepository,
            PlatformTransactionManager transactionManager) {
        this.dataSourceConfig = dataSourceConfig;
        this.userRepository = userRepository;
        this.staffRepository = staffRepository;
        this.doctorRepository = doctorRepository;
        this.patientRepository = patientRepository;
        this.appointmentRepository = appointmentRepository;
        this.consultationRepository = consultationRepository;
        this.prescriptionRepository = prescriptionRepository;
        this.labReportRepository = labReportRepository;
        this.requiresNewTx = new TransactionTemplate(transactionManager);
        this.requiresNewTx.setPropagationBehavior(TransactionDefinition.PROPAGATION_REQUIRES_NEW);
    }

    public boolean isDemoModeActive() {
        return demoSeedEnabled && dataSourceConfig.isUsingH2Fallback();
    }

    @EventListener(ApplicationReadyEvent.class)
    public void seedDemoDataIfH2Fallback() {
        if (!isDemoModeActive()) {
            return;
        }
        requiresNewTx.executeWithoutResult(status -> seedDemoRecords());
    }

    /**
     * In H2 fallback mode, binds a pre-seeded demo account (matched by verified JWT email)
     * to the real Supabase Auth user UUID (`sub`) so repository lookups by userId succeed.
     */
    public void rebindDemoUserIfH2(UUID jwtUserId, String jwtEmail) {
        if (!isDemoModeActive() || jwtUserId == null || jwtEmail == null || jwtEmail.isBlank()) {
            return;
        }
        String cleanEmail = jwtEmail.trim().toLowerCase();
        if (!REBINDABLE_DEMO_EMAILS.contains(cleanEmail)) {
            return;
        }

        synchronized (rebindLock) {
            requiresNewTx.executeWithoutResult(status -> {
                if (userRepository.findById(jwtUserId).isPresent()) {
                    return;
                }
                Optional<User> seededOpt = userRepository.findByEmail(cleanEmail);
                if (seededOpt.isEmpty()) {
                    return;
                }
                User oldUser = seededOpt.get();
                UUID oldUserId = oldUser.getId();

                // Free the unique email constraint before creating the Supabase-UID-matched row
                oldUser.setEmail("rebind-" + oldUserId + "@h2demo.invalid");
                userRepository.saveAndFlush(oldUser);

                User boundUser = new User(
                        jwtUserId,
                        cleanEmail,
                        oldUser.getRole(),
                        oldUser.getFirstName(),
                        oldUser.getLastName()
                );
                boundUser.setPhoneNumber(oldUser.getPhoneNumber());
                boundUser.setAvatarUrl(oldUser.getAvatarUrl());
                boundUser.setIsActive(oldUser.getIsActive());
                boundUser = userRepository.saveAndFlush(boundUser);

                final User targetUser = boundUser;
                staffRepository.findByUserId(oldUserId).ifPresent(staff -> {
                    staff.setUser(targetUser);
                    staffRepository.saveAndFlush(staff);
                });
                doctorRepository.findByUserId(oldUserId).ifPresent(doctor -> {
                    doctor.setUser(targetUser);
                    doctorRepository.saveAndFlush(doctor);
                });
                patientRepository.findByUserId(oldUserId).ifPresent(patient -> {
                    patient.setUser(targetUser);
                    patientRepository.saveAndFlush(patient);
                });

                userRepository.delete(oldUser);
                userRepository.flush();
                log.info("H2 Demo Mode: bound {} ({}) to authenticated Supabase UID {}", cleanEmail, targetUser.getRole(), jwtUserId);
            });
        }
    }

    private void seedDemoRecords() {
        if (userRepository.count() > 0) {
            return;
        }

        OffsetDateTime now = OffsetDateTime.now(ZoneOffset.UTC);

        // 1. Users + Staff + Doctors
        User recUser = createUser(DEMO_RECEPTIONIST_EMAIL, UserRole.RECEPTIONIST, "Aarti", "Sharma", "+91 9810033003");
        createStaff(recUser, "REC-1001", "Front Desk", UserRole.RECEPTIONIST, "Front Desk Operations");

        User docUser = createUser(DEMO_DOCTOR_EMAIL, UserRole.DOCTOR, "Priya", "Mehta", "+91 9810011001");
        createStaff(docUser, "DOC-1001", "Cardiology", UserRole.DOCTOR, "Personal Email: priya.mehta.demo@gmail.com | OPD Hours: 09:00 AM - 04:00 PM");
        Doctor primaryDoctor = createDoctor(docUser, "MED-DOC-1001", "Cardiology", "MBBS, MD (Cardiology)",
                BigDecimal.valueOf(500.00), "Senior Consultant Cardiologist at MediSphere.");

        User altDocUser = createUser(DEMO_DOCTOR_ALT_EMAIL, UserRole.DOCTOR, "Rahul", "Verma", "+91 9810044004");
        createStaff(altDocUser, "DOC-1002", "General Medicine", UserRole.DOCTOR, "OPD Hours: 10:00 AM - 06:00 PM");
        Doctor altDoctor = createDoctor(altDocUser, "MED-DOC-1002", "General Medicine", "MBBS, MD (Internal Medicine)",
                BigDecimal.valueOf(350.00), "General Physician and Preventive Care Specialist.");

        User labUser = createUser(DEMO_LAB_EMAIL, UserRole.LABORATORY_STAFF, "Kiran", "Patel", "+91 9810022002");
        createStaff(labUser, "LAB-1001", "Pathology & Laboratory", UserRole.LABORATORY_STAFF,
                "Personal Email: kiran.patel.demo@gmail.com | Shift: Morning");

        User patUser = createUser(DEMO_PATIENT_EMAIL, UserRole.PATIENT, "Arjun", "Sen", "+91 9820010001");

        // 2. Patients (linked patient + walk-in patient)
        Patient arjun = createPatient(
                patUser, "PAT-1001", "Arjun", "Sen", "+91 9820010001", DEMO_PATIENT_EMAIL,
                LocalDate.of(1991, 5, 14), "Male", "O+", "MG Road, Bengaluru",
                "Sneha Sen", "+91 9820010099", "Penicillin"
        );
        Patient meera = createPatient(
                null, "PAT-1002", "Meera", "Nair", "+91 9820020002", "meera.nair@gmail.com",
                LocalDate.of(1987, 11, 22), "Female", "A+", "Indiranagar, Bengaluru",
                "Rajesh Nair", "+91 9820020099", "None"
        );

        // 3. Appointments
        Appointment completedAppt = createAppointment(
                "APT-1001", arjun, primaryDoctor,
                now.minusDays(2), now.minusDays(2).plusMinutes(30),
                "COMPLETED", "Chest discomfort and fatigue checkup"
        );
        LocalDate tomorrow = LocalDate.now(ZoneOffset.UTC).plusDays(1);
        createAppointment(
                "APT-1002", meera, primaryDoctor,
                tomorrow.atTime(10, 0).atOffset(ZoneOffset.UTC), tomorrow.atTime(10, 30).atOffset(ZoneOffset.UTC),
                "SCHEDULED", "Routine blood pressure follow-up"
        );
        createAppointment(
                "APT-1003", arjun, altDoctor,
                tomorrow.atTime(11, 30).atOffset(ZoneOffset.UTC), tomorrow.atTime(12, 0).atOffset(ZoneOffset.UTC),
                "CONFIRMED", "General wellness & medication review"
        );

        // 4. Consultation + Prescription
        Consultation cons = new Consultation();
        cons.setAppointment(completedAppt);
        cons.setPatient(arjun);
        cons.setDoctor(primaryDoctor);
        cons.setChiefComplaint("Mild chest tightness on exertion");
        cons.setSymptoms("Occasional palpitations, mild shortness of breath");
        cons.setDiagnosis("Borderline hypertension & dyslipidemia");
        cons.setClinicalNotes("BP 142/90 mmHg, ECG sinus rhythm, advised Lipid Profile and CBC.");
        cons.setTreatmentPlan("Start low-dose statin and dietary sodium restriction.");
        cons.setFollowUpInstructions("Review with Lipid Profile results in 7 days.");
        cons.setStatus("COMPLETED");
        cons.setConsultationDate(now.minusDays(2));
        cons = consultationRepository.saveAndFlush(cons);

        Prescription rx = new Prescription();
        rx.setConsultation(cons);
        rx.setPatient(arjun);
        rx.setDoctor(primaryDoctor);
        rx.setMedicationName("Atorvastatin");
        rx.setDosage("10 mg");
        rx.setFrequency("Once daily at bedtime");
        rx.setDuration("30 days");
        rx.setInstructions("Take after dinner; avoid grapefruit juice.");
        rx.setStatus("ACTIVE");
        rx.setPrescribedAt(now.minusDays(2));
        prescriptionRepository.saveAndFlush(rx);

        // 5. Lab Reports across all workflow statuses
        createLabReport(arjun, primaryDoctor, "Complete Blood Count (CBC)", "Hematology",
                "ORDERED", "ROUTINE", "Blood", null, "PENDING_COLLECTION", null, null,
                null, null, false, null, now.minusHours(2), null, null, null, "Fasting not required");

        createLabReport(meera, primaryDoctor, "Lipid Profile", "Biochemistry",
                "SAMPLE_COLLECTED", "URGENT", "Serum", "BAR-1002-LP", "COLLECTED", now.minusHours(1), "Kiran Patel",
                null, null, false, null, now.minusHours(3), null, null, null, "12-hour fasting sample");

        createLabReport(arjun, primaryDoctor, "HbA1c (Glycated Hemoglobin)", "Biochemistry",
                "IN_PROGRESS", "ROUTINE", "Blood", "BAR-1003-HB", "COLLECTED", now.minusHours(4), "Kiran Patel",
                null, null, false, "Analyzer calibration verified", now.minusHours(5), null, null, null, null);

        createLabReport(arjun, primaryDoctor, "Troponin-I Cardiac Marker", "Cardiology Lab",
                "COMPLETED", "STAT", "Serum", "BAR-1004-TR", "COLLECTED", now.minusDays(1), "Kiran Patel",
                "0.09 ng/mL (Mildly elevated)", "< 0.04 ng/mL", true, "Repeat specimen checked; value confirmed on analyzer.",
                now.minusDays(1), now.minusHours(20), "Kiran Patel", now.minusHours(19), "Flagged for physician review");

        log.info("================================================================================");
        log.info("Initialized H2 Local Demo Dataset (Doctor DOC-1001, Lab LAB-1001, Receptionist REC-1001, Patient PAT-1001/1002).");
        log.info("Supply SPRING_DATASOURCE_PASSWORD to switch to live Supabase PostgreSQL.");
        log.info("================================================================================");
    }

    private User createUser(String email, UserRole role, String first, String last, String phone) {
        UUID seedId = UUID.nameUUIDFromBytes(("h2-demo-" + email).getBytes(StandardCharsets.UTF_8));
        User u = new User(seedId, email, role, first, last);
        u.setPhoneNumber(phone);
        u.setIsActive(true);
        return userRepository.saveAndFlush(u);
    }

    private Staff createStaff(User user, String staffId, String department, UserRole role, String notes) {
        Staff s = new Staff(user, staffId, department, role);
        s.setStaffLoginId(user.getEmail());
        s.setInvitationStatus(StaffInvitationStatus.ACTIVE);
        s.setActivatedAt(OffsetDateTime.now(ZoneOffset.UTC));
        s.setIsActive(true);
        s.setNotes(notes);
        return staffRepository.saveAndFlush(s);
    }

    private Doctor createDoctor(User user, String license, String specialization, String qualification, BigDecimal fee, String bio) {
        Doctor d = new Doctor();
        d.setUser(user);
        d.setLicenseNumber(license);
        d.setSpecialization(specialization);
        d.setQualification(qualification);
        d.setConsultationFee(fee);
        d.setIsAvailable(true);
        d.setBiography(bio);
        return doctorRepository.saveAndFlush(d);
    }

    private Patient createPatient(
            User user, String code, String first, String last, String phone, String contactEmail,
            LocalDate dob, String gender, String bloodGroup, String address, String emergencyName, String emergencyPhone, String allergies) {
        Patient p = new Patient();
        p.setUser(user);
        p.setPatientCode(code);
        p.setFirstName(first);
        p.setLastName(last);
        p.setPhoneNumber(phone);
        p.setContactEmail(contactEmail);
        p.setDateOfBirth(dob);
        p.setGender(gender);
        p.setBloodGroup(bloodGroup);
        p.setAddressLine(address);
        p.setEmergencyContactName(emergencyName);
        p.setEmergencyContactPhone(emergencyPhone);
        p.setKnownAllergies(allergies);
        return patientRepository.saveAndFlush(p);
    }

    private Appointment createAppointment(
            String apptNo, Patient patient, Doctor doctor,
            OffsetDateTime start, OffsetDateTime end, String status, String reason) {
        Appointment appt = new Appointment();
        appt.setAppointmentNumber(apptNo);
        appt.setPatient(patient);
        appt.setDoctor(doctor);
        appt.setScheduledStartTime(start);
        appt.setScheduledEndTime(end);
        appt.setStatus(status);
        appt.setReasonForVisit(reason);
        return appointmentRepository.saveAndFlush(appt);
    }

    private LabReport createLabReport(
            Patient patient, Doctor doctor, String testName, String category,
            String status, String priority, String specimenType, String barcode, String sampleStatus,
            OffsetDateTime collectedAt, String collectedBy, String resultSummary, String normalRange,
            boolean isAbnormal, String techNotes, OffsetDateTime orderedAt, OffsetDateTime completedAt,
            String finalizedBy, OffsetDateTime finalizedAt, String notes) {
        LabReport r = new LabReport();
        r.setPatient(patient);
        r.setDoctor(doctor);
        r.setTestName(testName);
        r.setCategory(category);
        r.setStatus(status);
        r.setPriority(priority);
        r.setSpecimenType(specimenType);
        r.setSampleBarcode(barcode);
        r.setSampleStatus(sampleStatus);
        r.setSampleCollectedAt(collectedAt);
        r.setSampleCollectedBy(collectedBy);
        r.setResultSummary(resultSummary);
        r.setNormalRange(normalRange);
        r.setIsAbnormal(isAbnormal);
        r.setTechnicianNotes(techNotes);
        r.setOrderedAt(orderedAt);
        r.setCompletedAt(completedAt);
        r.setFinalizedBy(finalizedBy);
        r.setFinalizedAt(finalizedAt);
        r.setNotes(notes);
        return labReportRepository.saveAndFlush(r);
    }
}

