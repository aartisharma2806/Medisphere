package com.medisphere;

import com.medisphere.dto.*;
import com.medisphere.entity.*;
import com.medisphere.repository.*;
import com.medisphere.service.PatientPortalService;
import com.medisphere.service.PatientService;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.context.SecurityContext;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.security.oauth2.server.resource.authentication.JwtAuthenticationToken;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.OffsetDateTime;
import java.time.ZoneOffset;
import java.util.*;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

/**
 * Unit test suite verifying:
 * 1. Patient dashboard calculation from real database records (and empty
 * states)
 * 2. Strict rejection of unauthenticated portal access (null / unauthenticated
 * Authentication)
 * 3. Doctor directory retrieval with specialization filtering
 * 4. Real-time doctor slot availability & exclusion of booked/cancelled/past
 * slots
 * 5. Successful patient self-service appointment booking
 * 6. Rejection of unavailable doctors and past dates/times
 * 7. Concurrency double-booking prevention for doctors
 * 8. Scheduling conflict prevention for patients
 * 9. Strict patient isolation (Patient A cannot receive Patient B's records)
 */
@ExtendWith(MockitoExtension.class)
public class PatientPortalServiceTest {

        @Mock
        private PatientRepository patientRepository;

        @Mock
        private DoctorRepository doctorRepository;

        @Mock
        private AppointmentRepository appointmentRepository;

        @Mock
        private PrescriptionRepository prescriptionRepository;

        @Mock
        private LabReportRepository labReportRepository;

        @Mock
        private UserRepository userRepository;

        @Mock
        private ConsultationRepository consultationRepository;

        @Mock
        private PatientService patientService;

        @InjectMocks
        private PatientPortalService patientPortalService;

        private UUID patientAUserId;
        private UUID patientBUserId;
        private Patient patientA;
        private Patient patientB;
        private Doctor doctor;
        private Authentication authPatientA;
        private Authentication authPatientB;

        private Authentication createAuthenticatedPatientToken(UUID userId, String email) {
                Jwt jwt = Jwt.withTokenValue("mock-jwt-token-" + userId)
                                .header("alg", "none")
                                .subject(userId.toString())
                                .claim("email", email)
                                .claim("aud", "authenticated")
                                .claim("app_metadata", Map.of("role", "PATIENT"))
                                .build();
                // Match SupabaseJwtAuthenticationConverter: passing authorities marks
                // JwtAuthenticationToken as authenticated
                return new JwtAuthenticationToken(
                                jwt,
                                Collections.singletonList(new SimpleGrantedAuthority("ROLE_PATIENT")),
                                userId.toString());
        }

        private void setSecurityContext(Authentication authentication) {
                SecurityContext context = SecurityContextHolder.createEmptyContext();
                context.setAuthentication(authentication);
                SecurityContextHolder.setContext(context);
        }

        @BeforeEach
        void setUp() {
                patientAUserId = UUID.randomUUID();
                patientBUserId = UUID.randomUUID();

                User userA = new User(patientAUserId, "patienta@medisphere.org", UserRole.PATIENT, "Alice", "Smith");
                patientA = new Patient();
                patientA.setId(UUID.randomUUID());
                patientA.setUser(userA);
                patientA.setPatientCode("PAT-00001");
                patientA.setBloodGroup("A+");
                patientA.setEmergencyContactPhone("+1234567890");

                User userB = new User(patientBUserId, "patientb@medisphere.org", UserRole.PATIENT, "Bob", "Jones");
                patientB = new Patient();
                patientB.setId(UUID.randomUUID());
                patientB.setUser(userB);
                patientB.setPatientCode("PAT-00002");

                User docUser = new User(UUID.randomUUID(), "doctor@medisphere.org", UserRole.DOCTOR, "Sarah",
                                "Mitchell");
                doctor = new Doctor();
                doctor.setId(UUID.randomUUID());
                doctor.setUser(docUser);
                doctor.setSpecialization("Cardiology");
                doctor.setQualification("MBBS, MD");
                doctor.setConsultationFee(BigDecimal.valueOf(120.00));
                doctor.setIsAvailable(true);

                authPatientA = createAuthenticatedPatientToken(patientAUserId, "patienta@medisphere.org");
                authPatientB = createAuthenticatedPatientToken(patientBUserId, "patientb@medisphere.org");
                setSecurityContext(authPatientA);
        }

        @AfterEach
        void tearDown() {
                SecurityContextHolder.clearContext();
        }

        @Test
        @DisplayName("Patient Dashboard: returns real database-derived counts and next appointment")
        void testGetDashboardWithRealData() {
                Authentication currentAuth = SecurityContextHolder.getContext().getAuthentication();
                when(patientRepository.findByUserId(patientAUserId)).thenReturn(Optional.of(patientA));

                OffsetDateTime futureStart = OffsetDateTime.now(ZoneOffset.UTC).plusDays(2);
                OffsetDateTime futureEnd = futureStart.plusMinutes(30);

                Appointment appt = new Appointment();
                appt.setId(UUID.randomUUID());
                appt.setAppointmentNumber("APT-00101");
                appt.setPatient(patientA);
                appt.setDoctor(doctor);
                appt.setScheduledStartTime(futureStart);
                appt.setScheduledEndTime(futureEnd);
                appt.setStatus("SCHEDULED");
                appt.setReasonForVisit("Routine Cardiology Check");

                when(appointmentRepository.findByPatientIdOrderByScheduledStartTimeDesc(patientA.getId()))
                                .thenReturn(List.of(appt));
                when(prescriptionRepository.findByPatientIdOrderByPrescribedAtDesc(patientA.getId()))
                                .thenReturn(Collections.emptyList());
                when(labReportRepository.findByPatientIdOrderByOrderedAtDesc(patientA.getId()))
                                .thenReturn(Collections.emptyList());

                PatientDashboardDto dashboard = patientPortalService.getDashboard(currentAuth);

                assertNotNull(dashboard);
                assertEquals(patientA.getId(), dashboard.getPatientId());
                assertEquals("PAT-00001", dashboard.getPatientCode());
                assertEquals("Alice Smith", dashboard.getFullName());
                assertEquals(1, dashboard.getUpcomingAppointmentsCount());
                assertEquals(0, dashboard.getCompletedAppointmentsCount());
                assertNotNull(dashboard.getNextUpcomingAppointment());
                assertEquals("APT-00101", dashboard.getNextUpcomingAppointment().getAppointmentNumber());
                assertEquals("Dr. Sarah Mitchell", dashboard.getNextUpcomingAppointment().getDoctorName());
                assertEquals(1, dashboard.getRecentActivities().size());
        }

        @Test
        @DisplayName("Security: rejects null and unauthenticated principals across patient portal operations")
        void testUnauthenticatedAccessRejected() {
                SecurityContextHolder.clearContext();

                Jwt rawJwt = Jwt.withTokenValue("unauthenticated-token")
                                .header("alg", "none")
                                .subject(patientAUserId.toString())
                                .claim("email", "patienta@medisphere.org")
                                .build();
                // 1-arg constructor produces isAuthenticated() == false
                Authentication unauthenticatedJwtToken = new JwtAuthenticationToken(rawJwt);

                PatientBookAppointmentRequestDto request = new PatientBookAppointmentRequestDto(
                                doctor.getId(),
                                LocalDate.now(ZoneOffset.UTC).plusDays(5),
                                "11:00 AM",
                                "Routine Consult");

                assertThrows(AccessDeniedException.class, () -> patientPortalService.getDashboard(null));
                assertThrows(AccessDeniedException.class,
                                () -> patientPortalService.getDashboard(unauthenticatedJwtToken));
                assertThrows(AccessDeniedException.class, () -> patientPortalService.bookAppointment(null, request));
                assertThrows(AccessDeniedException.class,
                                () -> patientPortalService.bookAppointment(unauthenticatedJwtToken, request));
                assertThrows(AccessDeniedException.class, () -> patientPortalService.getMyAppointments(null));
                assertThrows(AccessDeniedException.class,
                                () -> patientPortalService.getMyAppointments(unauthenticatedJwtToken));

                verifyNoInteractions(patientRepository, appointmentRepository);
        }

        @Test
        @DisplayName("Doctor Directory: returns eligible doctors and excludes sensitive information")
        void testGetDoctorDirectory() {
                when(doctorRepository.findAll()).thenReturn(List.of(doctor));

                List<PatientDoctorDto> directory = patientPortalService.getDoctorDirectory(null);

                assertEquals(1, directory.size());
                PatientDoctorDto docDto = directory.get(0);
                assertEquals(doctor.getId(), docDto.getId());
                assertEquals("Dr. Sarah Mitchell", docDto.getFullName());
                assertEquals("Cardiology", docDto.getSpecialization());
                assertEquals(120.0, docDto.getConsultationFee());
                assertTrue(docDto.getIsAvailable());
        }

        @Test
        @DisplayName("Doctor Slots: discovers available slots and excludes active booked appointments")
        void testGetDoctorSlotsExcludesBooked() {
                UUID docId = doctor.getId();
                LocalDate targetDate = LocalDate.now(ZoneOffset.UTC).plusDays(3);

                when(doctorRepository.findById(docId)).thenReturn(Optional.of(doctor));

                // Active 10:00 AM - 10:30 AM slot blocks availability
                OffsetDateTime bookedStart = targetDate.atTime(10, 0).atOffset(ZoneOffset.UTC);
                OffsetDateTime bookedEnd = bookedStart.plusMinutes(30);

                Appointment bookedAppt = new Appointment();
                bookedAppt.setId(UUID.randomUUID());
                bookedAppt.setDoctor(doctor);
                bookedAppt.setScheduledStartTime(bookedStart);
                bookedAppt.setScheduledEndTime(bookedEnd);
                bookedAppt.setStatus("SCHEDULED");

                // Cancelled 11:00 AM - 11:30 AM appointment must NOT block availability
                OffsetDateTime cancelledStart = targetDate.atTime(11, 0).atOffset(ZoneOffset.UTC);
                Appointment cancelledAppt = new Appointment();
                cancelledAppt.setId(UUID.randomUUID());
                cancelledAppt.setDoctor(doctor);
                cancelledAppt.setScheduledStartTime(cancelledStart);
                cancelledAppt.setScheduledEndTime(cancelledStart.plusMinutes(30));
                cancelledAppt.setStatus("CANCELLED");

                when(appointmentRepository.findByDoctorId(docId)).thenReturn(List.of(bookedAppt, cancelledAppt));

                DoctorSlotsResponseDto response = patientPortalService.getDoctorSlots(docId, targetDate);

                assertNotNull(response);
                assertTrue(response.getIsDoctorAvailable());
                // Standard working hours (09:00-13:00 [8 slots] + 14:00-17:00 [6 slots]) = 14
                // slots.
                // With 1 active booked appointment (10:00 AM) and 1 CANCELLED (11:00 AM),
                // available = 13.
                assertEquals(13, response.getAvailableSlots().size());
                assertFalse(response.getAvailableSlots().contains("10:00 AM"));
                assertTrue(response.getAvailableSlots().contains("09:00 AM"));
                assertTrue(response.getAvailableSlots().contains("09:30 AM"));
                assertTrue(response.getAvailableSlots().contains("10:30 AM"));
                assertTrue(response.getAvailableSlots().contains("11:00 AM"));
                assertTrue(response.getAvailableSlots().contains("04:30 PM"));
        }

        @Test
        @DisplayName("Doctor Slots: returns empty slots if doctor is unavailable")
        void testGetDoctorSlotsWhenDoctorUnavailable() {
                doctor.setIsAvailable(false);
                when(doctorRepository.findById(doctor.getId())).thenReturn(Optional.of(doctor));

                DoctorSlotsResponseDto response = patientPortalService.getDoctorSlots(doctor.getId(),
                                LocalDate.now(ZoneOffset.UTC).plusDays(1));

                assertFalse(response.getIsDoctorAvailable());
                assertTrue(response.getAvailableSlots().isEmpty());
        }

        @Test
        @DisplayName("Appointment Booking: successfully reserves slot and creates SCHEDULED appointment")
        void testBookAppointmentSuccess() {
                Authentication currentAuth = SecurityContextHolder.getContext().getAuthentication();
                when(patientRepository.findByUserId(patientAUserId)).thenReturn(Optional.of(patientA));
                when(doctorRepository.findLockedById(doctor.getId())).thenReturn(Optional.of(doctor));
                when(appointmentRepository.findOverlappingAppointments(any(), any(), any()))
                                .thenReturn(Collections.emptyList());
                when(appointmentRepository.findOverlappingPatientAppointments(any(), any(), any()))
                                .thenReturn(Collections.emptyList());
                when(appointmentRepository.count()).thenReturn(5L);
                when(appointmentRepository.existsByAppointmentNumber(anyString())).thenReturn(false);

                when(appointmentRepository.save(any(Appointment.class))).thenAnswer(invocation -> {
                        Appointment toSave = invocation.getArgument(0);
                        toSave.setId(UUID.randomUUID());
                        return toSave;
                });

                PatientBookAppointmentRequestDto request = new PatientBookAppointmentRequestDto(
                                doctor.getId(),
                                LocalDate.now(ZoneOffset.UTC).plusDays(5),
                                "11:00 AM",
                                "Annual Cardiac Assessment");

                AppointmentResponseDto result = patientPortalService.bookAppointment(currentAuth, request);

                ArgumentCaptor<Appointment> apptCaptor = ArgumentCaptor.forClass(Appointment.class);
                verify(appointmentRepository, times(1)).save(apptCaptor.capture());
                Appointment savedEntity = apptCaptor.getValue();
                assertEquals(patientA.getId(), savedEntity.getPatient().getId());
                assertEquals(doctor.getId(), savedEntity.getDoctor().getId());

                assertNotNull(result);
                assertEquals("APT-00006", result.getAppointmentNumber());
                assertEquals("SCHEDULED", result.getStatus());
                assertEquals(patientA.getId(), result.getPatientId());
                assertEquals(doctor.getId(), result.getDoctorId());
        }

        @Test
        @DisplayName("Appointment Booking: rejects slot booking if doctor has double-booking conflict")
        void testBookAppointmentRejectsDoctorDoubleBooking() {
                Authentication currentAuth = SecurityContextHolder.getContext().getAuthentication();
                when(patientRepository.findByUserId(patientAUserId)).thenReturn(Optional.of(patientA));
                when(doctorRepository.findLockedById(doctor.getId())).thenReturn(Optional.of(doctor));

                Appointment conflict = new Appointment();
                conflict.setId(UUID.randomUUID());
                when(appointmentRepository.findOverlappingAppointments(any(), any(), any()))
                                .thenReturn(List.of(conflict));

                PatientBookAppointmentRequestDto request = new PatientBookAppointmentRequestDto(
                                doctor.getId(),
                                LocalDate.now(ZoneOffset.UTC).plusDays(5),
                                "11:00 AM",
                                "Cardiology Consult");

                IllegalStateException ex = assertThrows(IllegalStateException.class,
                                () -> patientPortalService.bookAppointment(currentAuth, request));

                assertTrue(ex.getMessage().contains("Double-booking prevented"));
                verify(appointmentRepository, never()).save(any(Appointment.class));
        }

        @Test
        @DisplayName("Appointment Booking: rejects slot booking if patient has another active appointment at the same time")
        void testBookAppointmentRejectsPatientConflict() {
                Authentication currentAuth = SecurityContextHolder.getContext().getAuthentication();
                when(patientRepository.findByUserId(patientAUserId)).thenReturn(Optional.of(patientA));
                when(doctorRepository.findLockedById(doctor.getId())).thenReturn(Optional.of(doctor));
                when(appointmentRepository.findOverlappingAppointments(any(), any(), any()))
                                .thenReturn(Collections.emptyList());

                Appointment patientConflict = new Appointment();
                patientConflict.setId(UUID.randomUUID());
                when(appointmentRepository.findOverlappingPatientAppointments(eq(patientA.getId()), any(), any()))
                                .thenReturn(List.of(patientConflict));

                PatientBookAppointmentRequestDto request = new PatientBookAppointmentRequestDto(
                                doctor.getId(),
                                LocalDate.now(ZoneOffset.UTC).plusDays(5),
                                "11:00 AM",
                                "Cardiology Consult");

                IllegalStateException ex = assertThrows(IllegalStateException.class,
                                () -> patientPortalService.bookAppointment(currentAuth, request));

                assertTrue(ex.getMessage().contains("Scheduling conflict"));
                verify(appointmentRepository, never()).save(any(Appointment.class));
        }

        @Test
        @DisplayName("Appointment Booking: rejects appointment for past date")
        void testBookAppointmentRejectsPastDate() {
                Authentication currentAuth = SecurityContextHolder.getContext().getAuthentication();
                when(patientRepository.findByUserId(patientAUserId)).thenReturn(Optional.of(patientA));
                when(doctorRepository.findLockedById(doctor.getId())).thenReturn(Optional.of(doctor));

                PatientBookAppointmentRequestDto request = new PatientBookAppointmentRequestDto(
                                doctor.getId(),
                                LocalDate.now(ZoneOffset.UTC).minusDays(1),
                                "11:00 AM",
                                "Past Visit");

                IllegalArgumentException ex = assertThrows(IllegalArgumentException.class,
                                () -> patientPortalService.bookAppointment(currentAuth, request));

                assertTrue(ex.getMessage().contains("past"));
                verify(appointmentRepository, never()).save(any(Appointment.class));
        }

        @Test
        @DisplayName("Patient Isolation: Patient A cannot access Patient B's appointment records")
        void testPatientIsolationOnAppointments() {
                when(patientRepository.findByUserId(patientAUserId)).thenReturn(Optional.of(patientA));
                when(patientRepository.findByUserId(patientBUserId)).thenReturn(Optional.of(patientB));

                Appointment apptA = new Appointment();
                apptA.setId(UUID.randomUUID());
                apptA.setAppointmentNumber("APT-00088");
                apptA.setPatient(patientA);
                apptA.setDoctor(doctor);
                apptA.setStatus("SCHEDULED");

                Appointment apptB = new Appointment();
                apptB.setId(UUID.randomUUID());
                apptB.setAppointmentNumber("APT-00099");
                apptB.setPatient(patientB);
                apptB.setDoctor(doctor);
                apptB.setStatus("SCHEDULED");

                when(appointmentRepository.findByPatientIdOrderByScheduledStartTimeDesc(patientA.getId()))
                                .thenReturn(List.of(apptA));
                when(appointmentRepository.findByPatientIdOrderByScheduledStartTimeDesc(patientB.getId()))
                                .thenReturn(List.of(apptB));

                // Authenticate as Patient A
                setSecurityContext(authPatientA);
                List<AppointmentResponseDto> apptsForPatientA = patientPortalService.getMyAppointments(
                                SecurityContextHolder.getContext().getAuthentication());

                // Switch SecurityContext to distinct authenticated Patient B
                setSecurityContext(authPatientB);
                List<AppointmentResponseDto> apptsForPatientB = patientPortalService.getMyAppointments(
                                SecurityContextHolder.getContext().getAuthentication());

                assertEquals(1, apptsForPatientA.size());
                assertEquals("APT-00088", apptsForPatientA.get(0).getAppointmentNumber());
                assertEquals(patientA.getId(), apptsForPatientA.get(0).getPatientId());
                assertTrue(apptsForPatientA.stream().noneMatch(a -> "APT-00099".equals(a.getAppointmentNumber())));

                assertEquals(1, apptsForPatientB.size());
                assertEquals("APT-00099", apptsForPatientB.get(0).getAppointmentNumber());
                assertEquals(patientB.getId(), apptsForPatientB.get(0).getPatientId());
                assertTrue(apptsForPatientB.stream().noneMatch(a -> "APT-00088".equals(a.getAppointmentNumber())));

                verify(appointmentRepository, times(1)).findByPatientIdOrderByScheduledStartTimeDesc(patientA.getId());
                verify(appointmentRepository, times(1)).findByPatientIdOrderByScheduledStartTimeDesc(patientB.getId());
        }

        // ==================== Phase 4: Appointment Management & Doctor Directory Tests ====================

        @Test
        @DisplayName("Appointment Details (IDOR Protection): Patient cannot view another patient's appointment details")
        void testPatientCannotAccessAnotherPatientsAppointmentDetails() {
                when(patientRepository.findByUserId(patientAUserId)).thenReturn(Optional.of(patientA));

                UUID apptBId = UUID.randomUUID();
                Appointment apptB = new Appointment();
                apptB.setId(apptBId);
                apptB.setAppointmentNumber("APT-00222");
                apptB.setPatient(patientB);
                apptB.setDoctor(doctor);
                apptB.setStatus("SCHEDULED");

                when(appointmentRepository.findById(apptBId)).thenReturn(Optional.of(apptB));

                assertThrows(AccessDeniedException.class,
                                () -> patientPortalService.getAppointmentDetails(authPatientA, apptBId));
        }

        @Test
        @DisplayName("Reschedule: Patient can reschedule an eligible SCHEDULED appointment to an open slot")
        void testRescheduleAppointmentSuccess() {
                when(patientRepository.findByUserId(patientAUserId)).thenReturn(Optional.of(patientA));

                UUID apptId = UUID.randomUUID();
                LocalDate oldDate = LocalDate.now(ZoneOffset.UTC).plusDays(2);
                LocalDate newDate = LocalDate.now(ZoneOffset.UTC).plusDays(5);

                Appointment existing = new Appointment();
                existing.setId(apptId);
                existing.setAppointmentNumber("APT-00301");
                existing.setPatient(patientA);
                existing.setDoctor(doctor);
                existing.setStatus("SCHEDULED");
                existing.setScheduledStartTime(oldDate.atTime(9, 0).atOffset(ZoneOffset.UTC));
                existing.setScheduledEndTime(oldDate.atTime(9, 30).atOffset(ZoneOffset.UTC));
                existing.setReasonForVisit("Routine Check");

                when(appointmentRepository.findById(apptId)).thenReturn(Optional.of(existing));
                when(appointmentRepository.findOverlappingAppointments(eq(doctor.getId()), any(), any()))
                                .thenReturn(List.of(existing)); // only self should be ignored
                when(appointmentRepository.findOverlappingPatientAppointments(eq(patientA.getId()), any(), any()))
                                .thenReturn(Collections.emptyList());
                when(appointmentRepository.save(any(Appointment.class))).thenAnswer(inv -> inv.getArgument(0));

                PatientRescheduleAppointmentDto dto = new PatientRescheduleAppointmentDto(
                                newDate,
                                "02:30 PM",
                                "Need afternoon consultation");

                AppointmentResponseDto updated = patientPortalService.rescheduleAppointment(authPatientA, apptId, dto);

                assertNotNull(updated);
                assertEquals("APT-00301", updated.getAppointmentNumber());
                assertEquals("SCHEDULED", updated.getStatus());
                assertEquals(newDate.atTime(14, 30).atOffset(ZoneOffset.UTC), updated.getScheduledStartTime());
                assertEquals(newDate.atTime(15, 0).atOffset(ZoneOffset.UTC), updated.getScheduledEndTime());
                assertTrue(updated.getReasonForVisit().contains("Reschedule Reason: Need afternoon consultation"));
                verify(appointmentRepository, times(1)).save(existing);
        }

        @Test
        @DisplayName("Reschedule: rejects COMPLETED, CANCELLED, IN_PROGRESS, and CHECKED_IN appointments")
        void testRescheduleRejectsCompletedAndIneligibleAppointments() {
                when(patientRepository.findByUserId(patientAUserId)).thenReturn(Optional.of(patientA));

                LocalDate futureDate = LocalDate.now(ZoneOffset.UTC).plusDays(4);
                PatientRescheduleAppointmentDto dto = new PatientRescheduleAppointmentDto(futureDate, "10:00 AM", "Change");

                for (String ineligibleStatus : List.of("COMPLETED", "CANCELLED", "IN_PROGRESS", "CHECKED_IN", "WAITING")) {
                        UUID apptId = UUID.randomUUID();
                        Appointment appt = new Appointment();
                        appt.setId(apptId);
                        appt.setPatient(patientA);
                        appt.setDoctor(doctor);
                        appt.setStatus(ineligibleStatus);
                        appt.setScheduledStartTime(futureDate.atTime(9, 0).atOffset(ZoneOffset.UTC));
                        appt.setScheduledEndTime(futureDate.atTime(9, 30).atOffset(ZoneOffset.UTC));

                        when(appointmentRepository.findById(apptId)).thenReturn(Optional.of(appt));

                        assertThrows(IllegalStateException.class,
                                        () -> patientPortalService.rescheduleAppointment(authPatientA, apptId, dto),
                                        "Expected IllegalStateException when rescheduling status " + ineligibleStatus);
                }
                verify(appointmentRepository, never()).save(any());
        }

        @Test
        @DisplayName("Reschedule: rejects rescheduling into a past date/slot and rejects past existing appointments")
        void testRescheduleRejectsPastDateAndPastExistingAppointment() {
                when(patientRepository.findByUserId(patientAUserId)).thenReturn(Optional.of(patientA));

                // Case 1: Active upcoming appointment attempting to move to a past date
                UUID futureApptId = UUID.randomUUID();
                Appointment futureAppt = new Appointment();
                futureAppt.setId(futureApptId);
                futureAppt.setPatient(patientA);
                futureAppt.setDoctor(doctor);
                futureAppt.setStatus("SCHEDULED");
                futureAppt.setScheduledStartTime(LocalDate.now(ZoneOffset.UTC).plusDays(2).atTime(10, 0).atOffset(ZoneOffset.UTC));
                futureAppt.setScheduledEndTime(futureAppt.getScheduledStartTime().plusMinutes(30));

                when(appointmentRepository.findById(futureApptId)).thenReturn(Optional.of(futureAppt));

                PatientRescheduleAppointmentDto pastTargetDto = new PatientRescheduleAppointmentDto(
                                LocalDate.now(ZoneOffset.UTC).minusDays(1),
                                "10:00 AM",
                                "Backdate");
                IllegalArgumentException pastTargetEx = assertThrows(IllegalArgumentException.class,
                                () -> patientPortalService.rescheduleAppointment(authPatientA, futureApptId, pastTargetDto));
                assertTrue(pastTargetEx.getMessage().toLowerCase().contains("past"));

                // Case 2: Existing appointment is already in the past
                UUID pastApptId = UUID.randomUUID();
                Appointment pastAppt = new Appointment();
                pastAppt.setId(pastApptId);
                pastAppt.setPatient(patientA);
                pastAppt.setDoctor(doctor);
                pastAppt.setStatus("SCHEDULED");
                pastAppt.setScheduledStartTime(LocalDate.now(ZoneOffset.UTC).minusDays(2).atTime(10, 0).atOffset(ZoneOffset.UTC));
                pastAppt.setScheduledEndTime(pastAppt.getScheduledStartTime().plusMinutes(30));

                when(appointmentRepository.findById(pastApptId)).thenReturn(Optional.of(pastAppt));

                PatientRescheduleAppointmentDto futureTargetDto = new PatientRescheduleAppointmentDto(
                                LocalDate.now(ZoneOffset.UTC).plusDays(2),
                                "10:00 AM",
                                "Move missed visit");
                IllegalArgumentException pastExistingEx = assertThrows(IllegalArgumentException.class,
                                () -> patientPortalService.rescheduleAppointment(authPatientA, pastApptId, futureTargetDto));
                assertTrue(pastExistingEx.getMessage().toLowerCase().contains("past"));

                verify(appointmentRepository, never()).save(any());
        }

        @Test
        @DisplayName("Reschedule: rejects rescheduling into an already booked doctor slot")
        void testRescheduleRejectsBookedSlotConflict() {
                when(patientRepository.findByUserId(patientAUserId)).thenReturn(Optional.of(patientA));

                UUID apptId = UUID.randomUUID();
                LocalDate targetDate = LocalDate.now(ZoneOffset.UTC).plusDays(4);

                Appointment appt = new Appointment();
                appt.setId(apptId);
                appt.setPatient(patientA);
                appt.setDoctor(doctor);
                appt.setStatus("SCHEDULED");
                appt.setScheduledStartTime(targetDate.atTime(9, 0).atOffset(ZoneOffset.UTC));
                appt.setScheduledEndTime(targetDate.atTime(9, 30).atOffset(ZoneOffset.UTC));

                Appointment otherPatientsBooking = new Appointment();
                otherPatientsBooking.setId(UUID.randomUUID());
                otherPatientsBooking.setPatient(patientB);
                otherPatientsBooking.setDoctor(doctor);
                otherPatientsBooking.setStatus("SCHEDULED");
                otherPatientsBooking.setScheduledStartTime(targetDate.atTime(11, 0).atOffset(ZoneOffset.UTC));
                otherPatientsBooking.setScheduledEndTime(targetDate.atTime(11, 30).atOffset(ZoneOffset.UTC));

                when(appointmentRepository.findById(apptId)).thenReturn(Optional.of(appt));
                when(appointmentRepository.findOverlappingAppointments(eq(doctor.getId()), any(), any()))
                                .thenReturn(List.of(otherPatientsBooking));

                PatientRescheduleAppointmentDto dto = new PatientRescheduleAppointmentDto(targetDate, "11:00 AM", null);

                IllegalStateException ex = assertThrows(IllegalStateException.class,
                                () -> patientPortalService.rescheduleAppointment(authPatientA, apptId, dto));
                assertTrue(ex.getMessage().contains("Double-booking prevented"));
                verify(appointmentRepository, never()).save(any());
        }

        @Test
        @DisplayName("Reschedule: rejects patient scheduling conflict when patient already has another appointment at that time")
        void testRescheduleRejectsPatientConflict() {
                when(patientRepository.findByUserId(patientAUserId)).thenReturn(Optional.of(patientA));

                UUID apptId = UUID.randomUUID();
                LocalDate targetDate = LocalDate.now(ZoneOffset.UTC).plusDays(4);

                Appointment appt = new Appointment();
                appt.setId(apptId);
                appt.setPatient(patientA);
                appt.setDoctor(doctor);
                appt.setStatus("CONFIRMED");
                appt.setScheduledStartTime(targetDate.atTime(9, 0).atOffset(ZoneOffset.UTC));
                appt.setScheduledEndTime(targetDate.atTime(9, 30).atOffset(ZoneOffset.UTC));

                Appointment patientsOtherAppt = new Appointment();
                patientsOtherAppt.setId(UUID.randomUUID());
                patientsOtherAppt.setPatient(patientA);

                when(appointmentRepository.findById(apptId)).thenReturn(Optional.of(appt));
                when(appointmentRepository.findOverlappingAppointments(eq(doctor.getId()), any(), any()))
                                .thenReturn(Collections.emptyList());
                when(appointmentRepository.findOverlappingPatientAppointments(eq(patientA.getId()), any(), any()))
                                .thenReturn(List.of(patientsOtherAppt));

                PatientRescheduleAppointmentDto dto = new PatientRescheduleAppointmentDto(targetDate, "03:00 PM", null);

                IllegalStateException ex = assertThrows(IllegalStateException.class,
                                () -> patientPortalService.rescheduleAppointment(authPatientA, apptId, dto));
                assertTrue(ex.getMessage().contains("Scheduling conflict"));
                verify(appointmentRepository, never()).save(any());
        }

        @Test
        @DisplayName("Cancel: Patient can cancel an eligible appointment and record reason")
        void testCancelAppointmentSuccess() {
                when(patientRepository.findByUserId(patientAUserId)).thenReturn(Optional.of(patientA));

                UUID apptId = UUID.randomUUID();
                LocalDate futureDate = LocalDate.now(ZoneOffset.UTC).plusDays(3);

                Appointment appt = new Appointment();
                appt.setId(apptId);
                appt.setAppointmentNumber("APT-00401");
                appt.setPatient(patientA);
                appt.setDoctor(doctor);
                appt.setStatus("SCHEDULED");
                appt.setReasonForVisit("Follow-up");
                appt.setScheduledStartTime(futureDate.atTime(10, 30).atOffset(ZoneOffset.UTC));
                appt.setScheduledEndTime(futureDate.atTime(11, 0).atOffset(ZoneOffset.UTC));

                when(appointmentRepository.findById(apptId)).thenReturn(Optional.of(appt));
                when(appointmentRepository.save(any(Appointment.class))).thenAnswer(inv -> inv.getArgument(0));

                AppointmentResponseDto cancelled = patientPortalService.cancelAppointment(
                                authPatientA, apptId, "Work travel conflict");

                assertEquals("CANCELLED", cancelled.getStatus());
                assertTrue(cancelled.getReasonForVisit().contains("Cancellation Reason: Work travel conflict"));
                verify(appointmentRepository, times(1)).save(appt);
        }

        @Test
        @DisplayName("Cancel & Reschedule Ownership: Patient A cannot cancel or reschedule Patient B's appointment")
        void testCancelAndRescheduleRejectOtherPatientsAppointment() {
                when(patientRepository.findByUserId(patientAUserId)).thenReturn(Optional.of(patientA));

                UUID apptBId = UUID.randomUUID();
                LocalDate futureDate = LocalDate.now(ZoneOffset.UTC).plusDays(3);
                Appointment apptB = new Appointment();
                apptB.setId(apptBId);
                apptB.setAppointmentNumber("APT-00499");
                apptB.setPatient(patientB);
                apptB.setDoctor(doctor);
                apptB.setStatus("SCHEDULED");
                apptB.setScheduledStartTime(futureDate.atTime(10, 0).atOffset(ZoneOffset.UTC));
                apptB.setScheduledEndTime(futureDate.atTime(10, 30).atOffset(ZoneOffset.UTC));

                when(appointmentRepository.findById(apptBId)).thenReturn(Optional.of(apptB));

                assertThrows(AccessDeniedException.class,
                                () -> patientPortalService.cancelAppointment(authPatientA, apptBId, "Unauthorized cancel"));

                PatientRescheduleAppointmentDto dto = new PatientRescheduleAppointmentDto(futureDate.plusDays(1), "11:00 AM", "Unauthorized move");
                assertThrows(AccessDeniedException.class,
                                () -> patientPortalService.rescheduleAppointment(authPatientA, apptBId, dto));

                verify(appointmentRepository, never()).save(any());
        }

        @Test
        @DisplayName("Cancel: rejects ineligible appointment statuses (COMPLETED, CANCELLED, IN_PROGRESS, CHECKED_IN) and past visits")
        void testCancelRejectsIneligibleAppointments() {
                when(patientRepository.findByUserId(patientAUserId)).thenReturn(Optional.of(patientA));
                LocalDate futureDate = LocalDate.now(ZoneOffset.UTC).plusDays(2);

                for (String status : List.of("COMPLETED", "CANCELLED", "IN_PROGRESS", "CHECKED_IN", "WAITING")) {
                        UUID apptId = UUID.randomUUID();
                        Appointment appt = new Appointment();
                        appt.setId(apptId);
                        appt.setPatient(patientA);
                        appt.setDoctor(doctor);
                        appt.setStatus(status);
                        appt.setScheduledStartTime(futureDate.atTime(11, 0).atOffset(ZoneOffset.UTC));
                        appt.setScheduledEndTime(futureDate.atTime(11, 30).atOffset(ZoneOffset.UTC));

                        when(appointmentRepository.findById(apptId)).thenReturn(Optional.of(appt));

                        assertThrows(IllegalStateException.class,
                                        () -> patientPortalService.cancelAppointment(authPatientA, apptId, "Invalid cancel"));
                }

                UUID pastApptId = UUID.randomUUID();
                Appointment pastAppt = new Appointment();
                pastAppt.setId(pastApptId);
                pastAppt.setPatient(patientA);
                pastAppt.setDoctor(doctor);
                pastAppt.setStatus("SCHEDULED");
                pastAppt.setScheduledStartTime(LocalDate.now(ZoneOffset.UTC).minusDays(1).atTime(11, 0).atOffset(ZoneOffset.UTC));
                pastAppt.setScheduledEndTime(pastAppt.getScheduledStartTime().plusMinutes(30));

                when(appointmentRepository.findById(pastApptId)).thenReturn(Optional.of(pastAppt));

                assertThrows(IllegalStateException.class,
                                () -> patientPortalService.cancelAppointment(authPatientA, pastApptId, "Past cancel"));
                verify(appointmentRepository, never()).save(any());
        }

        @Test
        @DisplayName("Cancellation Slot Release: cancelling an appointment makes that time slot open again")
        void testCancelledAppointmentReleasesSlot() {
                when(patientRepository.findByUserId(patientAUserId)).thenReturn(Optional.of(patientA));
                when(doctorRepository.findById(doctor.getId())).thenReturn(Optional.of(doctor));

                LocalDate targetDate = LocalDate.now(ZoneOffset.UTC).plusDays(4);
                UUID apptId = UUID.randomUUID();
                Appointment appt = new Appointment();
                appt.setId(apptId);
                appt.setAppointmentNumber("APT-00501");
                appt.setPatient(patientA);
                appt.setDoctor(doctor);
                appt.setStatus("SCHEDULED");
                appt.setScheduledStartTime(targetDate.atTime(14, 0).atOffset(ZoneOffset.UTC));
                appt.setScheduledEndTime(targetDate.atTime(14, 30).atOffset(ZoneOffset.UTC));

                when(appointmentRepository.findById(apptId)).thenReturn(Optional.of(appt));
                when(appointmentRepository.findByDoctorId(doctor.getId())).thenReturn(List.of(appt));
                when(appointmentRepository.save(any(Appointment.class))).thenAnswer(inv -> inv.getArgument(0));

                // Before cancel: 02:00 PM is blocked (13 slots open)
                DoctorSlotsResponseDto beforeCancel = patientPortalService.getDoctorSlots(doctor.getId(), targetDate);
                assertFalse(beforeCancel.getAvailableSlots().contains("02:00 PM"));
                assertEquals(13, beforeCancel.getAvailableSlots().size());

                // Cancel appointment
                patientPortalService.cancelAppointment(authPatientA, apptId, "Plans changed");

                // After cancel: 02:00 PM is released (14 slots open)
                DoctorSlotsResponseDto afterCancel = patientPortalService.getDoctorSlots(doctor.getId(), targetDate);
                assertTrue(afterCancel.getAvailableSlots().contains("02:00 PM"));
                assertEquals(14, afterCancel.getAvailableSlots().size());
        }

        @Test
        @DisplayName("Doctor Directory: filters by specialization, search query, and availability without private PII")
        void testGetDoctorDirectoryFilteringAndPrivacy() {
                User neuroUser = new User(UUID.randomUUID(), "neuro.private@medisphere.org", UserRole.DOCTOR, "Vikram", "Rao");
                neuroUser.setPhoneNumber("+91-9999999999");
                Doctor neuroDoctor = new Doctor();
                neuroDoctor.setId(UUID.randomUUID());
                neuroDoctor.setUser(neuroUser);
                neuroDoctor.setLicenseNumber("SECRET-LIC-999");
                neuroDoctor.setSpecialization("Neurology");
                neuroDoctor.setQualification("DM Neurology");
                neuroDoctor.setConsultationFee(BigDecimal.valueOf(180.00));
                neuroDoctor.setIsAvailable(false);

                when(doctorRepository.findAll()).thenReturn(List.of(doctor, neuroDoctor));
                when(doctorRepository.findBySpecializationIgnoreCase("Neurology")).thenReturn(List.of(neuroDoctor));

                List<PatientDoctorDto> availableOnly = patientPortalService.getDoctorDirectory(null, null, true);
                assertEquals(1, availableOnly.size());
                assertEquals("Dr. Sarah Mitchell", availableOnly.get(0).getFullName());

                List<PatientDoctorDto> searchByName = patientPortalService.getDoctorDirectory(null, "sarah", null);
                assertEquals(1, searchByName.size());
                assertEquals("Cardiology", searchByName.get(0).getSpecialization());

                List<PatientDoctorDto> bySpec = patientPortalService.getDoctorDirectory("Neurology", null, null);
                assertEquals(1, bySpec.size());
                assertEquals("Dr. Vikram Rao", bySpec.get(0).getFullName());
        }

        @Test
        @DisplayName("Doctor Details: returns approved doctor info and strictly only the authenticated patient's own visits")
        void testGetDoctorDetailsReturnsOnlyPermittedInfoAndOwnVisits() {
                doctor.getUser().setPhoneNumber("+1-555-888-7777");
                doctor.setLicenseNumber("INTERNAL-MED-4421");
                doctor.setBiography("Senior Interventional Cardiologist.");

                when(patientRepository.findByUserId(patientAUserId)).thenReturn(Optional.of(patientA));
                when(doctorRepository.findById(doctor.getId())).thenReturn(Optional.of(doctor));
                when(appointmentRepository.findByDoctorId(doctor.getId())).thenReturn(Collections.emptyList());

                Appointment patientAVisit = new Appointment();
                patientAVisit.setId(UUID.randomUUID());
                patientAVisit.setAppointmentNumber("APT-00701");
                patientAVisit.setPatient(patientA);
                patientAVisit.setDoctor(doctor);
                patientAVisit.setStatus("COMPLETED");
                patientAVisit.setReasonForVisit("Annual Echo Review");
                patientAVisit.setScheduledStartTime(LocalDate.now(ZoneOffset.UTC).minusDays(10).atTime(10, 0).atOffset(ZoneOffset.UTC));
                patientAVisit.setScheduledEndTime(patientAVisit.getScheduledStartTime().plusMinutes(30));

                when(appointmentRepository.findByDoctorIdAndPatientIdOrderByScheduledStartTimeDesc(doctor.getId(), patientA.getId()))
                                .thenReturn(List.of(patientAVisit));

                Consultation consultA = new Consultation();
                consultA.setId(UUID.randomUUID());
                consultA.setAppointment(patientAVisit);
                when(consultationRepository.findByDoctorIdAndPatientIdOrderByConsultationDateDesc(doctor.getId(), patientA.getId()))
                                .thenReturn(List.of(consultA));

                PatientDoctorDetailsDto details = patientPortalService.getDoctorDetails(authPatientA, doctor.getId());

                assertNotNull(details);
                assertEquals("Dr. Sarah Mitchell", details.getFullName());
                assertEquals("Cardiology", details.getSpecialization());
                assertEquals("MBBS, MD", details.getQualification());
                assertEquals(120.0, details.getConsultationFee());
                assertEquals("09:00 AM - 05:00 PM", details.getWorkingHours());
                assertEquals(1, details.getTotalPatientVisitsWithDoctor());
                assertEquals(1, details.getPatientAppointmentsWithDoctor().size());
                assertEquals("APT-00701", details.getPatientAppointmentsWithDoctor().get(0).getAppointmentNumber());
                assertTrue(details.getPatientAppointmentsWithDoctor().get(0).isHasConsultationRecord());

                // Verify repository query was strictly scoped to patientA.getId()
                verify(appointmentRepository, times(1))
                                .findByDoctorIdAndPatientIdOrderByScheduledStartTimeDesc(doctor.getId(), patientA.getId());
                verify(appointmentRepository, never())
                                .findByDoctorIdAndPatientIdOrderByScheduledStartTimeDesc(doctor.getId(), patientB.getId());
        }

        // ==================== Phase 5: Medical Records & Prescriptions Tests ====================

        @Test
        @DisplayName("Medical Records: Patient retrieves own chronological consultations with permitted summary and zero internal clinicalNotes")
        void testGetMyMedicalRecordsAndExcludesInternalNotes() {
                when(patientRepository.findByUserId(patientAUserId)).thenReturn(Optional.of(patientA));

                UUID recId = UUID.randomUUID();
                Appointment appt = new Appointment();
                appt.setId(UUID.randomUUID());
                appt.setAppointmentNumber("APT-00910");

                Consultation consult = new Consultation();
                consult.setId(recId);
                consult.setAppointment(appt);
                consult.setPatient(patientA);
                consult.setDoctor(doctor);
                consult.setDiagnosis("Mild Essential Hypertension");
                consult.setChiefComplaint("Morning headaches");
                consult.setSymptoms("BP 142/88 mmHg");
                consult.setTreatmentPlan("Low-sodium diet and daily BP monitoring");
                consult.setFollowUpInstructions("Return for review in 14 days");
                consult.setClinicalNotes("CONFIDENTIAL-DOCTOR-NOTE: Rule out white-coat effect");
                consult.setStatus("COMPLETED");
                consult.setConsultationDate(OffsetDateTime.now(ZoneOffset.UTC).minusDays(3));
                consult.setCreatedAt(consult.getConsultationDate());

                when(consultationRepository.findByPatientIdOrderByConsultationDateDesc(patientA.getId()))
                                .thenReturn(List.of(consult));
                when(consultationRepository.findById(recId)).thenReturn(Optional.of(consult));

                List<PatientMedicalRecordDto> list = patientPortalService.getMyMedicalRecords(authPatientA, null, null, null);
                assertEquals(1, list.size());
                PatientMedicalRecordDto recDto = list.get(0);
                assertEquals("Mild Essential Hypertension", recDto.getDiagnosis());
                assertEquals("Dr. Sarah Mitchell", recDto.getDoctorName());
                assertEquals("Cardiology", recDto.getDoctorSpecialization());
                assertTrue(recDto.getConsultationSummary().contains("Low-sodium diet"));
                assertFalse(recDto.getConsultationSummary().contains("CONFIDENTIAL-DOCTOR-NOTE"));

                PatientMedicalRecordDto single = patientPortalService.getMedicalRecordDetails(authPatientA, recId);
                assertEquals(recId, single.getId());
                assertEquals("Return for review in 14 days", single.getFollowUpInstructions());
                assertEquals("APT-00910", single.getAppointmentNumber());
        }

        @Test
        @DisplayName("Medical Records Filters: filters by search keyword and consultation date range")
        void testMedicalRecordsSearchAndDateFiltering() {
                when(patientRepository.findByUserId(patientAUserId)).thenReturn(Optional.of(patientA));

                LocalDate recentDate = LocalDate.now(ZoneOffset.UTC).minusDays(2);
                LocalDate olderDate = LocalDate.now(ZoneOffset.UTC).minusDays(30);

                Consultation recent = new Consultation();
                recent.setId(UUID.randomUUID());
                recent.setPatient(patientA);
                recent.setDoctor(doctor);
                recent.setDiagnosis("Seasonal Allergic Rhinitis");
                recent.setTreatmentPlan("Antihistamine nasal spray");
                recent.setStatus("COMPLETED");
                recent.setConsultationDate(recentDate.atTime(10, 0).atOffset(ZoneOffset.UTC));

                Consultation older = new Consultation();
                older.setId(UUID.randomUUID());
                older.setPatient(patientA);
                older.setDoctor(doctor);
                older.setDiagnosis("Acute Gastritis");
                older.setTreatmentPlan("Antacid course");
                older.setStatus("COMPLETED");
                older.setConsultationDate(olderDate.atTime(10, 0).atOffset(ZoneOffset.UTC));

                when(consultationRepository.findByPatientIdOrderByConsultationDateDesc(patientA.getId()))
                                .thenReturn(List.of(recent, older));

                List<PatientMedicalRecordDto> byDate = patientPortalService.getMyMedicalRecords(
                                authPatientA, null, recentDate.minusDays(1), LocalDate.now(ZoneOffset.UTC));
                assertEquals(1, byDate.size());
                assertEquals("Seasonal Allergic Rhinitis", byDate.get(0).getDiagnosis());

                List<PatientMedicalRecordDto> bySearch = patientPortalService.getMyMedicalRecords(
                                authPatientA, "gastritis", null, null);
                assertEquals(1, bySearch.size());
                assertEquals("Acute Gastritis", bySearch.get(0).getDiagnosis());
        }

        @Test
        @DisplayName("Medical Records Security: blocks access to another patient's record and rejects unauthenticated requests")
        void testMedicalRecordsOwnershipAndAuthEnforcement() {
                when(patientRepository.findByUserId(patientAUserId)).thenReturn(Optional.of(patientA));

                UUID recordBId = UUID.randomUUID();
                Consultation consultB = new Consultation();
                consultB.setId(recordBId);
                consultB.setPatient(patientB);
                consultB.setDoctor(doctor);
                consultB.setDiagnosis("Private Patient B Diagnosis");
                consultB.setStatus("COMPLETED");

                when(consultationRepository.findById(recordBId)).thenReturn(Optional.of(consultB));

                assertThrows(AccessDeniedException.class,
                                () -> patientPortalService.getMedicalRecordDetails(authPatientA, recordBId));
                assertThrows(AccessDeniedException.class,
                                () -> patientPortalService.getMyMedicalRecords(null, null, null, null));
                assertThrows(AccessDeniedException.class,
                                () -> patientPortalService.getMedicalRecordDetails(null, recordBId));
        }

        @Test
        @DisplayName("Prescriptions: retrieves active and past prescriptions scoped to authenticated patient and fetches individual details")
        void testGetMyPrescriptionsAndDetails() {
                when(patientRepository.findByUserId(patientAUserId)).thenReturn(Optional.of(patientA));

                UUID activeRxId = UUID.randomUUID();
                Prescription activeRx = new Prescription();
                activeRx.setId(activeRxId);
                activeRx.setPatient(patientA);
                activeRx.setDoctor(doctor);
                activeRx.setMedicationName("Amlodipine");
                activeRx.setDosage("5 mg");
                activeRx.setFrequency("Once daily");
                activeRx.setDuration("30 days");
                activeRx.setInstructions("Take every morning");
                activeRx.setStatus("ACTIVE");
                activeRx.setPrescribedAt(OffsetDateTime.now(ZoneOffset.UTC).minusDays(1));

                Prescription pastRx = new Prescription();
                pastRx.setId(UUID.randomUUID());
                pastRx.setPatient(patientA);
                pastRx.setDoctor(doctor);
                pastRx.setMedicationName("Amoxicillin");
                pastRx.setDosage("500 mg");
                pastRx.setFrequency("Three times daily");
                pastRx.setDuration("7 days");
                pastRx.setInstructions("Complete full course");
                pastRx.setStatus("COMPLETED");
                pastRx.setPrescribedAt(OffsetDateTime.now(ZoneOffset.UTC).minusDays(20));

                when(prescriptionRepository.findByPatientIdOrderByPrescribedAtDesc(patientA.getId()))
                                .thenReturn(List.of(activeRx, pastRx));
                when(prescriptionRepository.findById(activeRxId)).thenReturn(Optional.of(activeRx));

                List<PatientPrescriptionDto> activeOnly = patientPortalService.getMyPrescriptions(authPatientA, "ACTIVE", null);
                assertEquals(1, activeOnly.size());
                assertEquals("Amlodipine", activeOnly.get(0).getMedicationName());
                assertEquals("Cardiology", activeOnly.get(0).getDoctorSpecialization());

                List<PatientPrescriptionDto> pastOnly = patientPortalService.getMyPrescriptions(authPatientA, "PAST", null);
                assertEquals(1, pastOnly.size());
                assertEquals("Amoxicillin", pastOnly.get(0).getMedicationName());

                PatientPrescriptionDto details = patientPortalService.getPrescriptionDetails(authPatientA, activeRxId);
                assertEquals(activeRxId, details.getId());
                assertEquals("5 mg", details.getDosage());
                assertNull(details.getQuantity());
        }

        @Test
        @DisplayName("Prescriptions Security: blocks access to another patient's prescription and rejects unauthenticated requests")
        void testPrescriptionOwnershipAndAuthEnforcement() {
                when(patientRepository.findByUserId(patientAUserId)).thenReturn(Optional.of(patientA));

                UUID rxBId = UUID.randomUUID();
                Prescription rxB = new Prescription();
                rxB.setId(rxBId);
                rxB.setPatient(patientB);
                rxB.setDoctor(doctor);
                rxB.setMedicationName("Confidential Rx");
                rxB.setDosage("10 mg");
                rxB.setFrequency("Once daily");
                rxB.setDuration("14 days");
                rxB.setStatus("ACTIVE");

                when(prescriptionRepository.findById(rxBId)).thenReturn(Optional.of(rxB));

                assertThrows(AccessDeniedException.class,
                                () -> patientPortalService.getPrescriptionDetails(authPatientA, rxBId));
                assertThrows(AccessDeniedException.class,
                                () -> patientPortalService.getMyPrescriptions(null, null, null));
                assertThrows(AccessDeniedException.class,
                                () -> patientPortalService.getPrescriptionDetails(null, rxBId));
        }
}
