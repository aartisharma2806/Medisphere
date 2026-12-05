package com.medisphere.service;

import com.medisphere.dto.*;
import com.medisphere.dto.ReceptionistDashboardDto.AppointmentSummaryDto;
import com.medisphere.dto.ReceptionistDashboardDto.DoctorSummaryDto;
import com.medisphere.entity.Appointment;
import com.medisphere.entity.Doctor;
import com.medisphere.entity.Patient;
import com.medisphere.entity.Staff;
import com.medisphere.entity.User;
import com.medisphere.entity.UserRole;
import com.medisphere.exception.ResourceNotFoundException;
import com.medisphere.repository.AppointmentRepository;
import com.medisphere.repository.DoctorRepository;
import com.medisphere.repository.PatientRepository;
import com.medisphere.repository.StaffRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.time.LocalTime;
import java.time.OffsetDateTime;
import java.time.ZoneOffset;
import java.time.format.DateTimeFormatter;
import java.util.*;
import java.util.stream.Collectors;

/**
 * Service managing Reception Desk operations, KPI metrics, intake scheduling, doctor availability, and dispatch coordination.
 */
@Service
public class ReceptionistService {

    private static final Logger log = LoggerFactory.getLogger(ReceptionistService.class);

    private final PatientRepository patientRepository;
    private final AppointmentRepository appointmentRepository;
    private final DoctorRepository doctorRepository;
    private final StaffRepository staffRepository;

    public ReceptionistService(
            PatientRepository patientRepository,
            AppointmentRepository appointmentRepository,
            DoctorRepository doctorRepository) {
        this(patientRepository, appointmentRepository, doctorRepository, null);
    }

    @org.springframework.beans.factory.annotation.Autowired
    public ReceptionistService(
            PatientRepository patientRepository,
            AppointmentRepository appointmentRepository,
            DoctorRepository doctorRepository,
            StaffRepository staffRepository) {
        this.patientRepository = patientRepository;
        this.appointmentRepository = appointmentRepository;
        this.doctorRepository = doctorRepository;
        this.staffRepository = staffRepository;
    }

    /**
     * Retrieves aggregated operational KPI statistics for the Reception Desk.
     */
    @Transactional(readOnly = true)
    public ReceptionistDashboardDto getDashboardOverview() {
        OffsetDateTime now = OffsetDateTime.now(ZoneOffset.UTC);
        OffsetDateTime startOfDay = LocalDate.now(ZoneOffset.UTC).atStartOfDay().atOffset(ZoneOffset.UTC);
        OffsetDateTime endOfDay = startOfDay.plusDays(1).minusNanos(1);

        long totalPatients = patientRepository.count();
        long todayAppointments = appointmentRepository.countByScheduledStartTimeBetween(startOfDay, endOfDay);
        long waitingPatients = appointmentRepository.countByScheduledStartTimeBetweenAndStatusIn(
                startOfDay, endOfDay, Arrays.asList("WAITING", "CHECKED_IN"));
        long inProgressPatients = appointmentRepository.countByScheduledStartTimeBetweenAndStatus(
                startOfDay, endOfDay, "IN_PROGRESS");
        long completedAppointments = appointmentRepository.countByScheduledStartTimeBetweenAndStatus(
                startOfDay, endOfDay, "COMPLETED");
        long cancelledAppointments = appointmentRepository.countByScheduledStartTimeBetweenAndStatus(
                startOfDay, endOfDay, "CANCELLED");
        List<Doctor> activeDoctors = doctorRepository.findAll().stream()
                .filter(this::isDoctorSelectable)
                .collect(Collectors.toList());
        long availableDoctors = activeDoctors.size();
        long upcomingAppointments = appointmentRepository.countByScheduledStartTimeAfterAndStatus(now, "SCHEDULED");

        // Fetch recent/upcoming today's appointments for instant overview
        List<Appointment> todayList = appointmentRepository.findByScheduledStartTimeBetweenOrderByScheduledStartTimeAsc(startOfDay, endOfDay);
        List<AppointmentSummaryDto> appointmentSummaries = todayList.stream()
                .limit(10)
                .map(this::mapToAppointmentSummary)
                .collect(Collectors.toList());

        List<DoctorSummaryDto> doctorSummaries = activeDoctors.stream()
                .map(this::mapToDoctorSummary)
                .collect(Collectors.toList());

        return new ReceptionistDashboardDto(
                totalPatients,
                todayAppointments,
                waitingPatients,
                inProgressPatients,
                completedAppointments,
                cancelledAppointments,
                availableDoctors,
                upcomingAppointments,
                appointmentSummaries,
                doctorSummaries
        );
    }

    /**
     * Retrieves detailed doctor availability, workload, and computed open time slots for a given date.
     */
    @Transactional(readOnly = true)
    public List<DoctorAvailabilityDto> getDoctorAvailability(LocalDate date, String department) {
        LocalDate queryDate = (date != null) ? date : LocalDate.now(ZoneOffset.UTC);
        OffsetDateTime startOfDay = queryDate.atStartOfDay().atOffset(ZoneOffset.UTC);
        OffsetDateTime endOfDay = startOfDay.plusDays(1).minusNanos(1);

        List<Doctor> allDoctors;
        if (department != null && !department.trim().isBlank()) {
            allDoctors = doctorRepository.findBySpecializationIgnoreCase(department.trim());
        } else {
            allDoctors = doctorRepository.findAll();
        }

        List<DoctorAvailabilityDto> results = new ArrayList<>();

        for (Doctor doc : allDoctors) {
            if (!isDoctorAccountActive(doc)) {
                continue;
            }
            String doctorName = "Dr. Practitioner";
            if (doc.getUser() != null) {
                doctorName = "Dr. " + (doc.getUser().getFirstName() + " " + (doc.getUser().getLastName() != null ? doc.getUser().getLastName() : "")).trim();
            }

            // Get booked appointments for this doctor on this day
            List<Appointment> dayAppts = appointmentRepository.findByDoctorId(doc.getId()).stream()
                    .filter(a -> !"CANCELLED".equalsIgnoreCase(a.getStatus()))
                    .filter(a -> !a.getScheduledStartTime().isBefore(startOfDay) && !a.getScheduledStartTime().isAfter(endOfDay))
                    .collect(Collectors.toList());

            long assignedCount = dayAppts.size();

            // Compute available 30-minute consultation slots (09:00 to 17:00, lunch 13:00-14:00)
            boolean doctorSelectable = isDoctorSelectable(doc);
            List<String> availableSlots = new ArrayList<>();
            if (doctorSelectable) {
                availableSlots = calculateAvailableSlots(queryDate, dayAppts);
            }

            results.add(new DoctorAvailabilityDto(
                    doc.getId(),
                    doctorName,
                    doc.getSpecialization(),
                    doc.getSpecialization(),
                    doc.getQualification(),
                    doc.getConsultationFee() != null ? doc.getConsultationFee().doubleValue() : 0.0,
                    doctorSelectable,
                    "09:00 AM",
                    "05:00 PM",
                    assignedCount,
                    queryDate,
                    availableSlots
            ));
        }

        return results;
    }

    /**
     * Searches and filters appointment management records.
     */
    @Transactional(readOnly = true)
    public List<AppointmentResponseDto> getAppointments(String search, UUID doctorId, String status, LocalDate date) {
        OffsetDateTime startDate = null;
        OffsetDateTime endDate = null;
        if (date != null) {
            startDate = date.atStartOfDay().atOffset(ZoneOffset.UTC);
            endDate = startDate.plusDays(1).minusNanos(1);
        }

        String cleanStatus = (status != null && !status.trim().isBlank() && !"ALL".equalsIgnoreCase(status))
                ? status.trim().toUpperCase()
                : null;
        String cleanSearch = (search != null && !search.trim().isBlank()) ? search.trim() : null;

        List<Appointment> appointments = appointmentRepository.searchAppointments(
                doctorId, cleanStatus, startDate, endDate, cleanSearch
        );

        return appointments.stream().map(AppointmentResponseDto::fromEntity).collect(Collectors.toList());
    }

    /**
     * Retrieves single appointment details.
     */
    @Transactional(readOnly = true)
    public AppointmentResponseDto getAppointmentById(UUID id) {
        Appointment appt = appointmentRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Appointment", "id", id));
        return AppointmentResponseDto.fromEntity(appt);
    }

    /**
     * Reschedules an appointment with server-side validation, locking, and overlap checks.
     */
    @Transactional
    public AppointmentResponseDto rescheduleAppointment(UUID id, RescheduleAppointmentDto dto) {
        Appointment appointment = appointmentRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Appointment", "id", id));

        String currentStatus = appointment.getStatus() != null ? appointment.getStatus().trim().toUpperCase() : "";
        if ("COMPLETED".equals(currentStatus) || "CANCELLED".equals(currentStatus) || "NO_SHOW".equals(currentStatus)) {
            throw new IllegalStateException("Appointments with status '" + currentStatus + "' cannot be rescheduled.");
        }

        if (dto.getNewStartTime() == null || dto.getNewEndTime() == null
                || !dto.getNewEndTime().isAfter(dto.getNewStartTime())) {
            throw new IllegalArgumentException("Appointment end time must be strictly after the start time.");
        }
        if (dto.getNewStartTime().isBefore(OffsetDateTime.now(ZoneOffset.UTC))) {
            throw new IllegalArgumentException("Cannot reschedule an appointment to a time in the past.");
        }

        Doctor initialDoctor = appointment.getDoctor();
        if (initialDoctor == null || initialDoctor.getId() == null) {
            throw new IllegalStateException("Appointment is missing an assigned physician.");
        }
        UUID doctorId = initialDoctor.getId();
        Doctor doctor = doctorRepository.findLockedById(doctorId)
                .orElseThrow(() -> new ResourceNotFoundException("Doctor", "id", doctorId));
        if (!isDoctorSelectable(doctor)) {
            throw new IllegalStateException("Assigned doctor is currently inactive, unavailable, or reassigned.");
        }

        // Validate doctor double-booking on backend (excluding self)
        List<Appointment> overlaps = appointmentRepository.findOverlappingAppointments(doctorId, dto.getNewStartTime(), dto.getNewEndTime())
                .stream()
                .filter(a -> !a.getId().equals(id))
                .collect(Collectors.toList());

        if (!overlaps.isEmpty()) {
            throw new IllegalStateException("Double-booking prevented: Doctor already has an active appointment during this time slot.");
        }

        // Validate patient overlap on backend (excluding self)
        if (appointment.getPatient() != null && appointment.getPatient().getId() != null) {
            List<Appointment> patientOverlaps = appointmentRepository
                    .findOverlappingPatientAppointments(appointment.getPatient().getId(), dto.getNewStartTime(), dto.getNewEndTime())
                    .stream()
                    .filter(a -> !a.getId().equals(id))
                    .collect(Collectors.toList());
            if (!patientOverlaps.isEmpty()) {
                throw new IllegalStateException("Scheduling conflict: Patient already has another active appointment during this time slot.");
            }
        }

        appointment.setScheduledStartTime(dto.getNewStartTime());
        appointment.setScheduledEndTime(dto.getNewEndTime());
        if (dto.getReason() != null && !dto.getReason().trim().isBlank()) {
            appointment.setReasonForVisit(dto.getReason().trim());
        }
        appointment.setStatus("SCHEDULED");
        appointment = appointmentRepository.save(appointment);

        log.info("Rescheduled appointment {} to {}", appointment.getAppointmentNumber(), dto.getNewStartTime());
        return AppointmentResponseDto.fromEntity(appointment);
    }

    /**
     * Cancels an appointment.
     */
    @Transactional
    public AppointmentResponseDto cancelAppointment(UUID id, String reason) {
        Appointment appointment = appointmentRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Appointment", "id", id));

        appointment.setStatus("CANCELLED");
        if (reason != null && !reason.trim().isBlank()) {
            String updatedReason = (appointment.getReasonForVisit() != null ? appointment.getReasonForVisit() + " | Cancellation Reason: " : "Cancellation: ") + reason.trim();
            appointment.setReasonForVisit(updatedReason);
        }
        appointment = appointmentRepository.save(appointment);

        log.info("Cancelled appointment {}", appointment.getAppointmentNumber());
        return AppointmentResponseDto.fromEntity(appointment);
    }

    /**
     * Updates appointment status (e.g. CHECKED_IN, WAITING, IN_PROGRESS, COMPLETED, CANCELLED).
     */
    @Transactional
    public AppointmentResponseDto updateAppointmentStatus(UUID id, String newStatus) {
        Appointment appointment = appointmentRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Appointment", "id", id));

        String cleanStatus = newStatus.trim().toUpperCase();
        List<String> validStatuses = Arrays.asList("SCHEDULED", "CONFIRMED", "CHECKED_IN", "WAITING", "IN_PROGRESS", "COMPLETED", "CANCELLED");
        if (!validStatuses.contains(cleanStatus)) {
            throw new IllegalArgumentException("Invalid status '" + newStatus + "'. Allowed: " + validStatuses);
        }

        appointment.setStatus(cleanStatus);
        appointment = appointmentRepository.save(appointment);

        log.info("Updated status of appointment {} to {}", appointment.getAppointmentNumber(), cleanStatus);
        return AppointmentResponseDto.fromEntity(appointment);
    }

    private List<String> calculateAvailableSlots(LocalDate date, List<Appointment> bookedAppointments) {
        List<String> slots = new ArrayList<>();
        LocalTime[] slotTimes = {
                LocalTime.of(9, 0), LocalTime.of(9, 30),
                LocalTime.of(10, 0), LocalTime.of(10, 30),
                LocalTime.of(11, 0), LocalTime.of(11, 30),
                LocalTime.of(12, 0), LocalTime.of(12, 30),
                LocalTime.of(14, 0), LocalTime.of(14, 30),
                LocalTime.of(15, 0), LocalTime.of(15, 30),
                LocalTime.of(16, 0), LocalTime.of(16, 30)
        };

        DateTimeFormatter dtf = DateTimeFormatter.ofPattern("hh:mm a");

        for (LocalTime time : slotTimes) {
            OffsetDateTime slotStart = date.atTime(time).atOffset(ZoneOffset.UTC);
            OffsetDateTime slotEnd = slotStart.plusMinutes(30);

            boolean isBooked = bookedAppointments.stream().anyMatch(a ->
                    a.getScheduledStartTime().isBefore(slotEnd) && a.getScheduledEndTime().isAfter(slotStart));

            if (!isBooked) {
                slots.add(time.format(dtf));
            }
        }

        return slots;
    }

    private AppointmentSummaryDto mapToAppointmentSummary(Appointment a) {
        String patientName = "Patient";
        String patientCode = "PAT-UNKNOWN";
        if (a.getPatient() != null) {
            Patient p = a.getPatient();
            patientCode = p.getPatientCode();
            String effectiveName = p.getEffectiveFullName();
            patientName = "Unknown Patient".equals(effectiveName) ? "Patient" : effectiveName;
        }

        String doctorName = "Doctor";
        String doctorSpecialization = "General";
        if (a.getDoctor() != null) {
            Doctor d = a.getDoctor();
            doctorSpecialization = d.getSpecialization();
            if (d.getUser() != null) {
                doctorName = "Dr. " + (d.getUser().getFirstName() + " " + (d.getUser().getLastName() != null ? d.getUser().getLastName() : "")).trim();
            }
        }

        return new AppointmentSummaryDto(
                a.getId(),
                a.getAppointmentNumber(),
                patientName,
                patientCode,
                doctorName,
                doctorSpecialization,
                a.getScheduledStartTime(),
                a.getScheduledEndTime(),
                a.getStatus(),
                a.getReasonForVisit()
        );
    }

    private DoctorSummaryDto mapToDoctorSummary(Doctor d) {
        String doctorName = "Dr. Healthcare Provider";
        if (d.getUser() != null) {
            doctorName = "Dr. " + (d.getUser().getFirstName() + " " + (d.getUser().getLastName() != null ? d.getUser().getLastName() : "")).trim();
        }

        return new DoctorSummaryDto(
                d.getId(),
                doctorName,
                d.getSpecialization(),
                d.getQualification(),
                d.getIsAvailable(),
                d.getConsultationFee() != null ? d.getConsultationFee().doubleValue() : 0.0
        );
    }

    /**
     * Allocates a patient to a doctor, validates backend double-booking, generates unique appointment ID, and sets status.
     */
    @Transactional
    public AppointmentResponseDto allocatePatient(PatientAllocationRequestDto dto) {
        Patient patient = patientRepository.findById(dto.getPatientId())
                .orElseThrow(() -> new ResourceNotFoundException("Patient", "id", dto.getPatientId()));

        Doctor doctor = doctorRepository.findLockedById(dto.getDoctorId())
                .orElseThrow(() -> new ResourceNotFoundException("Doctor", "id", dto.getDoctorId()));

        if (!isDoctorSelectable(doctor)) {
            throw new IllegalStateException("Selected doctor is currently inactive, unavailable, or on leave.");
        }

        if (dto.getAppointmentDate().isBefore(LocalDate.now(ZoneOffset.UTC))) {
            throw new IllegalArgumentException("Cannot allocate an appointment for a date in the past.");
        }

        LocalTime slotTime = parseSlotTimeStrict(dto.getTimeSlot());
        OffsetDateTime startTime = dto.getAppointmentDate().atTime(slotTime).atOffset(ZoneOffset.UTC);
        OffsetDateTime endTime = startTime.plusMinutes(30);

        // Server-Side Double-Booking & Patient Conflict Validation
        List<Appointment> conflicts = appointmentRepository.findOverlappingAppointments(doctor.getId(), startTime, endTime);
        if (!conflicts.isEmpty()) {
            throw new IllegalStateException("Double-booking prevented: Doctor already has an active appointment during " + dto.getTimeSlot() + " on " + dto.getAppointmentDate());
        }

        List<Appointment> patientConflicts = appointmentRepository.findOverlappingPatientAppointments(patient.getId(), startTime, endTime);
        if (!patientConflicts.isEmpty()) {
            throw new IllegalStateException("Scheduling conflict: Patient already has an active appointment during " + dto.getTimeSlot() + " on " + dto.getAppointmentDate());
        }

        String appointmentNumber = generateUniqueAppointmentNumber();

        Appointment appt = new Appointment();
        appt.setAppointmentNumber(appointmentNumber);
        appt.setPatient(patient);
        appt.setDoctor(doctor);
        appt.setScheduledStartTime(startTime);
        appt.setScheduledEndTime(endTime);
        appt.setStatus(Boolean.TRUE.equals(dto.getIsWalkIn()) ? "WAITING" : "SCHEDULED");
        appt.setReasonForVisit(dto.getReasonForVisit() != null ? dto.getReasonForVisit().trim() : "Outpatient Consultation");
        appt.setCreatedAt(OffsetDateTime.now());

        appt = appointmentRepository.save(appt);
        log.info("Allocated appointment {} for patient {} with doctor {}", appointmentNumber, patient.getPatientCode(), doctor.getId());

        return AppointmentResponseDto.fromEntity(appt);
    }

    /**
     * Retrieves the real-time OPD patient queue with queue numbers and waiting duration.
     */
    @Transactional(readOnly = true)
    public List<QueueItemResponseDto> getPatientQueue(String filter) {
        LocalDate today = LocalDate.now(ZoneOffset.UTC);
        OffsetDateTime startOfDay = today.atStartOfDay().atOffset(ZoneOffset.UTC);
        OffsetDateTime endOfDay = startOfDay.plusDays(1).minusNanos(1);
        OffsetDateTime now = OffsetDateTime.now(ZoneOffset.UTC);

        List<Appointment> todayAppts = appointmentRepository.findByScheduledStartTimeBetweenOrderByScheduledStartTimeAsc(startOfDay, endOfDay);

        List<Appointment> filtered;
        if ("ACTIVE".equalsIgnoreCase(filter) || filter == null || filter.isBlank()) {
            filtered = todayAppts.stream()
                    .filter(a -> Arrays.asList("CHECKED_IN", "WAITING", "IN_PROGRESS").contains(a.getStatus()))
                    .collect(Collectors.toList());
        } else if ("COMPLETED".equalsIgnoreCase(filter)) {
            filtered = todayAppts.stream()
                    .filter(a -> "COMPLETED".equalsIgnoreCase(a.getStatus()))
                    .collect(Collectors.toList());
        } else {
            filtered = todayAppts.stream()
                    .filter(a -> !"CANCELLED".equalsIgnoreCase(a.getStatus()))
                    .collect(Collectors.toList());
        }

        List<QueueItemResponseDto> queue = new ArrayList<>();
        int seq = 1;

        for (Appointment a : filtered) {
            String patientName = "Patient";
            String patientCode = "PAT-UNKNOWN";
            String patientPhone = "";
            if (a.getPatient() != null) {
                patientCode = a.getPatient().getPatientCode();
                String effectiveName = a.getPatient().getEffectiveFullName();
                patientName = "Unknown Patient".equals(effectiveName) ? "Patient" : effectiveName;
                patientPhone = a.getPatient().getEffectivePhoneNumber() != null ? a.getPatient().getEffectivePhoneNumber() : "";
            }

            String doctorName = "Dr. Healthcare Provider";
            String doctorSpecialization = "General Medicine";
            if (a.getDoctor() != null) {
                doctorSpecialization = a.getDoctor().getSpecialization();
                if (a.getDoctor().getUser() != null) {
                    doctorName = "Dr. " + (a.getDoctor().getUser().getFirstName() + " " + (a.getDoctor().getUser().getLastName() != null ? a.getDoctor().getUser().getLastName() : "")).trim();
                }
            }

            long waitMinutes = 0;
            if (now.isAfter(a.getScheduledStartTime())) {
                waitMinutes = java.time.Duration.between(a.getScheduledStartTime(), now).toMinutes();
            }

            queue.add(new QueueItemResponseDto(
                    seq++,
                    a.getId(),
                    a.getAppointmentNumber(),
                    a.getPatient() != null ? a.getPatient().getId() : null,
                    patientCode,
                    patientName,
                    patientPhone,
                    a.getDoctor() != null ? a.getDoctor().getId() : null,
                    doctorName,
                    doctorSpecialization,
                    a.getScheduledStartTime(),
                    waitMinutes,
                    a.getStatus(),
                    a.getReasonForVisit()
            ));
        }

        return queue;
    }

    private LocalTime parseSlotTimeStrict(String slotStr) {
        if (slotStr == null || slotStr.trim().isBlank()) {
            throw new IllegalArgumentException("Consultation time slot cannot be blank.");
        }
        String clean = slotStr.trim().toUpperCase();
        LocalTime parsed;
        try {
            if (clean.contains("AM") || clean.contains("PM")) {
                DateTimeFormatter formatter = DateTimeFormatter.ofPattern("hh:mm a", Locale.ENGLISH);
                parsed = LocalTime.parse(clean, formatter);
            } else {
                parsed = LocalTime.parse(clean);
            }
        } catch (Exception e) {
            throw new IllegalArgumentException("Invalid consultation time slot format: '" + slotStr + "'.");
        }
        LocalTime[] permittedSlots = {
                LocalTime.of(9, 0), LocalTime.of(9, 30),
                LocalTime.of(10, 0), LocalTime.of(10, 30),
                LocalTime.of(11, 0), LocalTime.of(11, 30),
                LocalTime.of(12, 0), LocalTime.of(12, 30),
                LocalTime.of(14, 0), LocalTime.of(14, 30),
                LocalTime.of(15, 0), LocalTime.of(15, 30),
                LocalTime.of(16, 0), LocalTime.of(16, 30)
        };
        if (!Arrays.asList(permittedSlots).contains(parsed)) {
            throw new IllegalArgumentException("Selected time slot '" + slotStr + "' is outside hospital consultation hours.");
        }
        return parsed;
    }

    private synchronized String generateUniqueAppointmentNumber() {
        long count = appointmentRepository.count() + 1;
        String candidate = String.format("APT-%05d", count);
        int safety = 0;
        while (appointmentRepository.existsByAppointmentNumber(candidate) && safety < 1000) {
            count++;
            candidate = String.format("APT-%05d", count);
            safety++;
        }
        return candidate;
    }

    // Concurrent map to hold verified front-desk payments keyed by appointmentId
    private static final Map<UUID, PaidRecord> PAID_BILLS = new java.util.concurrent.ConcurrentHashMap<>();

    private static class PaidRecord {
        String paymentMethod;
        Double amount;
        OffsetDateTime paidAt;
        String reference;

        PaidRecord(String paymentMethod, Double amount, OffsetDateTime paidAt, String reference) {
            this.paymentMethod = paymentMethod;
            this.amount = amount;
            this.paidAt = paidAt;
            this.reference = reference;
        }
    }

    /**
     * Retrieves bills associated with outpatient consultation appointments.
     */
    @Transactional(readOnly = true)
    public List<BillResponseDto> getBills(String search, String status) {
        List<Appointment> appointments = appointmentRepository.findAll();
        List<BillResponseDto> bills = new ArrayList<>();

        for (Appointment a : appointments) {
            if ("CANCELLED".equalsIgnoreCase(a.getStatus())) {
                continue;
            }

            PaidRecord paid = PAID_BILLS.get(a.getId());
            boolean isPaid = paid != null;

            if ("PAID".equalsIgnoreCase(status) && !isPaid) continue;
            if ("PENDING".equalsIgnoreCase(status) && isPaid) continue;

            BillResponseDto bill = mapToBillResponse(a, paid);

            // Filter search by invoice, patient name, code, phone (null-safe for walk-in patients)
            if (search != null && !search.trim().isBlank()) {
                String q = search.trim().toLowerCase();
                boolean match = containsIgnoreCase(bill.getInvoiceNumber(), q) ||
                        containsIgnoreCase(bill.getPatientName(), q) ||
                        containsIgnoreCase(bill.getPatientCode(), q) ||
                        containsIgnoreCase(bill.getPatientPhone(), q);
                if (!match) continue;
            }

            bills.add(bill);
        }

        bills.sort((b1, b2) -> b2.getCreatedAt().compareTo(b1.getCreatedAt()));
        return bills;
    }

    /**
     * Records payment status through the approved front-desk payment workflow.
     */
    @Transactional
    public BillResponseDto recordPayment(UUID appointmentId, RecordPaymentRequestDto dto) {
        Appointment appointment = appointmentRepository.findById(appointmentId)
                .orElseThrow(() -> new ResourceNotFoundException("Appointment", "id", appointmentId));

        if ("CANCELLED".equalsIgnoreCase(appointment.getStatus())) {
            throw new IllegalStateException("Cannot record payment for a cancelled appointment.");
        }

        PAID_BILLS.put(appointmentId, new PaidRecord(
                dto.getPaymentMethod().trim().toUpperCase(),
                dto.getAmountPaid(),
                OffsetDateTime.now(),
                dto.getTransactionReference()
        ));

        log.info("Recorded payment for appointment {} via {}", appointment.getAppointmentNumber(), dto.getPaymentMethod());
        return mapToBillResponse(appointment, PAID_BILLS.get(appointmentId));
    }

    /**
     * Aggregates real-time notifications for the Reception Desk.
     */
    @Transactional(readOnly = true)
    public List<ReceptionistNotificationDto> getNotifications() {
        List<ReceptionistNotificationDto> list = new ArrayList<>();
        OffsetDateTime now = OffsetDateTime.now(ZoneOffset.UTC);
        LocalDate today = LocalDate.now(ZoneOffset.UTC);
        OffsetDateTime startOfDay = today.atStartOfDay().atOffset(ZoneOffset.UTC);
        OffsetDateTime endOfDay = startOfDay.plusDays(1).minusNanos(1);

        // 1. Long-waiting patients in lobby (> 20 mins)
        List<Appointment> todayAppts = appointmentRepository.findByScheduledStartTimeBetweenOrderByScheduledStartTimeAsc(startOfDay, endOfDay);
        for (Appointment a : todayAppts) {
            if (Arrays.asList("CHECKED_IN", "WAITING").contains(a.getStatus())) {
                if (now.isAfter(a.getScheduledStartTime())) {
                    long waitMins = java.time.Duration.between(a.getScheduledStartTime(), now).toMinutes();
                    if (waitMins >= 20) {
                        String patientName = (a.getPatient() != null && !a.getPatient().getEffectiveFirstName().isEmpty())
                                ? a.getPatient().getEffectiveFirstName()
                                : "Patient";
                        list.add(new ReceptionistNotificationDto(
                                "wait-" + a.getId(),
                                "Patient Waiting Prolonged",
                                patientName + " has been waiting for " + waitMins + " minutes for Dr. " + (a.getDoctor() != null && a.getDoctor().getUser() != null ? a.getDoctor().getUser().getLastName() : "Physician"),
                                "LONG_WAIT",
                                "WARNING",
                                now,
                                false
                        ));
                    }
                }
            }
        }

        // 2. Doctor Availability notices
        List<Doctor> offDutyDoctors = doctorRepository.findAll().stream()
                .filter(d -> isDoctorAccountActive(d) && !Boolean.TRUE.equals(d.getIsAvailable()))
                .collect(Collectors.toList());
        for (Doctor d : offDutyDoctors) {
            String name = d.getUser() != null ? d.getUser().getFirstName() + " " + d.getUser().getLastName() : "Doctor";
            list.add(new ReceptionistNotificationDto(
                    "doc-" + d.getId(),
                    "Doctor Unavailable / On Leave",
                    "Dr. " + name + " (" + d.getSpecialization() + ") is currently marked off-duty.",
                    "DOCTOR_UNAVAILABLE",
                    "INFO",
                    now,
                    false
            ));
        }

        // 3. New and upcoming appointments today
        for (Appointment a : todayAppts) {
            String patientName = (a.getPatient() != null && !a.getPatient().getEffectiveFirstName().isEmpty())
                    ? a.getPatient().getEffectiveFirstName()
                    : "Patient";
            if ("CANCELLED".equalsIgnoreCase(a.getStatus())) {
                list.add(new ReceptionistNotificationDto(
                        "cancel-" + a.getId(),
                        "Appointment Cancelled",
                        "Appointment #" + a.getAppointmentNumber() + " for " + patientName + " was marked cancelled.",
                        "CANCELLED_APPOINTMENT",
                        "DANGER",
                        a.getCreatedAt(),
                        false
                ));
            } else if ("SCHEDULED".equalsIgnoreCase(a.getStatus())) {
                list.add(new ReceptionistNotificationDto(
                        "sched-" + a.getId(),
                        "Appointment Scheduled",
                        "Appointment #" + a.getAppointmentNumber() + " registered for " + patientName + ".",
                        "NEW_APPOINTMENT",
                        "SUCCESS",
                        a.getCreatedAt(),
                        false
                ));
            }
        }

        // Sort by newest first
        list.sort((n1, n2) -> n2.getTimestamp().compareTo(n1.getTimestamp()));
        return list.stream().limit(25).collect(Collectors.toList());
    }

    private BillResponseDto mapToBillResponse(Appointment a, PaidRecord paid) {
        BillResponseDto dto = new BillResponseDto();
        dto.setId("BILL-" + a.getId());
        dto.setInvoiceNumber("INV-" + a.getAppointmentNumber());
        dto.setAppointmentId(a.getId());
        dto.setAppointmentNumber(a.getAppointmentNumber());
        dto.setCreatedAt(a.getCreatedAt());

        if (a.getPatient() != null) {
            Patient p = a.getPatient();
            dto.setPatientId(p.getId());
            dto.setPatientCode(p.getPatientCode());
            String effectiveName = p.getEffectiveFullName();
            dto.setPatientName("Unknown Patient".equals(effectiveName) ? "Walk-In Patient" : effectiveName);
            dto.setPatientPhone(p.getEffectivePhoneNumber());
        }

        double fee = 100.0;
        if (a.getDoctor() != null) {
            Doctor d = a.getDoctor();
            dto.setDoctorId(d.getId());
            dto.setDoctorSpecialization(d.getSpecialization());
            if (d.getConsultationFee() != null) {
                fee = d.getConsultationFee().doubleValue();
            }
            if (d.getUser() != null) {
                User u = d.getUser();
                dto.setDoctorName("Dr. " + (u.getFirstName() + " " + (u.getLastName() != null ? u.getLastName() : "")).trim());
            }
        }

        dto.setConsultationFee(fee);
        dto.setTaxAmount(0.0);
        dto.setTotalAmount(fee);

        if (paid != null) {
            dto.setPaymentStatus("PAID");
            dto.setPaymentMethod(paid.paymentMethod);
            dto.setPaidAt(paid.paidAt);
        } else {
            dto.setPaymentStatus("PENDING");
            dto.setPaymentMethod("UNPAID");
        }

        return dto;
    }

    private boolean containsIgnoreCase(String value, String needle) {
        return value != null && value.toLowerCase().contains(needle);
    }

    private boolean isDoctorAccountActive(Doctor doctor) {
        if (doctor == null || doctor.getUser() == null || Boolean.FALSE.equals(doctor.getUser().getIsActive())
                || doctor.getUser().getRole() != UserRole.DOCTOR) {
            return false;
        }
        if (staffRepository != null) {
            Optional<Staff> staffOpt = staffRepository.findByUserId(doctor.getUser().getId());
            if (staffOpt.isPresent()) {
                Staff staff = staffOpt.get();
                if (Boolean.FALSE.equals(staff.getIsActive()) || staff.getRole() != UserRole.DOCTOR) {
                    return false;
                }
            }
        }
        return true;
    }

    private boolean isDoctorSelectable(Doctor doctor) {
        return isDoctorAccountActive(doctor) && Boolean.TRUE.equals(doctor.getIsAvailable());
    }
}

