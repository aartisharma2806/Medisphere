package com.medisphere.repository;

import com.medisphere.entity.Appointment;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.time.OffsetDateTime;
import java.util.Collection;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

/**
 * Spring Data JPA Repository for Appointment records (`public.appointments`).
 */
@Repository
public interface AppointmentRepository extends JpaRepository<Appointment, UUID> {

    List<Appointment> findByDoctorId(UUID doctorId);

    List<Appointment> findByDoctorIdOrderByScheduledStartTimeAsc(UUID doctorId);

    List<Appointment> findByDoctorIdAndPatientIdOrderByScheduledStartTimeDesc(UUID doctorId, UUID patientId);

    long countByDoctorId(UUID doctorId);

    long countByDoctorIdAndStatus(UUID doctorId, String status);

    long countByDoctorIdAndScheduledStartTimeBetween(UUID doctorId, OffsetDateTime start, OffsetDateTime end);

    long countByDoctorIdAndScheduledStartTimeBetweenAndStatus(UUID doctorId, OffsetDateTime start, OffsetDateTime end, String status);

    long countByDoctorIdAndScheduledStartTimeBetweenAndStatusIn(UUID doctorId, OffsetDateTime start, OffsetDateTime end, Collection<String> statuses);

    List<Appointment> findByDoctorIdAndScheduledStartTimeBetweenOrderByScheduledStartTimeAsc(UUID doctorId, OffsetDateTime start, OffsetDateTime end);

    List<Appointment> findTop10ByDoctorIdAndScheduledStartTimeAfterOrderByScheduledStartTimeAsc(UUID doctorId, OffsetDateTime after);

    List<Appointment> findByPatientId(UUID patientId);

    long countByPatientId(UUID patientId);

    List<Appointment> findByPatientIdOrderByScheduledStartTimeDesc(UUID patientId);

    long countByPatientIdAndScheduledStartTimeAfterAndStatusNot(UUID patientId, OffsetDateTime after, String status);

    long countByPatientIdAndStatus(UUID patientId, String status);

    List<Appointment> findByPatientIdAndScheduledStartTimeAfterAndStatusNotInOrderByScheduledStartTimeAsc(
            UUID patientId, OffsetDateTime after, Collection<String> statuses);

    @Query("SELECT a FROM Appointment a WHERE a.patient.id = :patientId AND a.status <> 'CANCELLED' " +
           "AND (a.scheduledStartTime < :endTime AND a.scheduledEndTime > :startTime)")
    List<Appointment> findOverlappingPatientAppointments(
            @Param("patientId") UUID patientId,
            @Param("startTime") OffsetDateTime startTime,
            @Param("endTime") OffsetDateTime endTime);

    Optional<Appointment> findByAppointmentNumber(String appointmentNumber);

    boolean existsByAppointmentNumber(String appointmentNumber);

    long countByScheduledStartTimeBetween(OffsetDateTime start, OffsetDateTime end);

    long countByScheduledStartTimeBetweenAndStatus(OffsetDateTime start, OffsetDateTime end, String status);

    long countByScheduledStartTimeBetweenAndStatusIn(OffsetDateTime start, OffsetDateTime end, Collection<String> statuses);

    long countByScheduledStartTimeAfterAndStatus(OffsetDateTime after, String status);

    List<Appointment> findByScheduledStartTimeBetweenOrderByScheduledStartTimeAsc(OffsetDateTime start, OffsetDateTime end);

    List<Appointment> findTop10ByScheduledStartTimeAfterOrderByScheduledStartTimeAsc(OffsetDateTime after);

    @Query("SELECT a FROM Appointment a WHERE a.doctor.id = :doctorId AND a.status <> 'CANCELLED' " +
           "AND (a.scheduledStartTime < :endTime AND a.scheduledEndTime > :startTime)")
    List<Appointment> findOverlappingAppointments(
            @Param("doctorId") UUID doctorId,
            @Param("startTime") OffsetDateTime startTime,
            @Param("endTime") OffsetDateTime endTime);

    @Query("SELECT a FROM Appointment a LEFT JOIN a.patient p LEFT JOIN p.user pu LEFT JOIN a.doctor d LEFT JOIN d.user du WHERE " +
           "(:doctorId IS NULL OR d.id = :doctorId) AND " +
           "(:status IS NULL OR a.status = :status) AND " +
           "(:startDate IS NULL OR a.scheduledStartTime >= :startDate) AND " +
           "(:endDate IS NULL OR a.scheduledStartTime <= :endDate) AND " +
           "(:search IS NULL OR :search = '' OR " +
           " LOWER(a.appointmentNumber) LIKE LOWER(CONCAT('%', :search, '%')) OR " +
           " LOWER(p.patientCode) LIKE LOWER(CONCAT('%', :search, '%')) OR " +
           " LOWER(COALESCE(p.firstName, '')) LIKE LOWER(CONCAT('%', :search, '%')) OR " +
           " LOWER(COALESCE(p.lastName, '')) LIKE LOWER(CONCAT('%', :search, '%')) OR " +
           " LOWER(COALESCE(p.phoneNumber, '')) LIKE LOWER(CONCAT('%', :search, '%')) OR " +
           " (pu IS NOT NULL AND (" +
           "   LOWER(COALESCE(pu.firstName, '')) LIKE LOWER(CONCAT('%', :search, '%')) OR " +
           "   LOWER(COALESCE(pu.lastName, '')) LIKE LOWER(CONCAT('%', :search, '%')) OR " +
           "   LOWER(COALESCE(pu.phoneNumber, '')) LIKE LOWER(CONCAT('%', :search, '%'))" +
           " )) OR " +
           " (du IS NOT NULL AND (" +
           "   LOWER(COALESCE(du.firstName, '')) LIKE LOWER(CONCAT('%', :search, '%')) OR " +
           "   LOWER(COALESCE(du.lastName, '')) LIKE LOWER(CONCAT('%', :search, '%'))" +
           " ))) " +
           "ORDER BY a.scheduledStartTime DESC")
    List<Appointment> searchAppointments(
            @Param("doctorId") UUID doctorId,
            @Param("status") String status,
            @Param("startDate") OffsetDateTime startDate,
            @Param("endDate") OffsetDateTime endDate,
            @Param("search") String search);
}

