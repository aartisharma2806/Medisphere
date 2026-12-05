package com.medisphere.repository;

import com.medisphere.entity.Consultation;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

/**
 * Spring Data JPA Repository for Consultation records (`public.consultations`).
 */
@Repository
public interface ConsultationRepository extends JpaRepository<Consultation, UUID> {

    List<Consultation> findByDoctorIdOrderByConsultationDateDesc(UUID doctorId);

    List<Consultation> findByPatientIdOrderByConsultationDateDesc(UUID patientId);

    long countByPatientId(UUID patientId);

    List<Consultation> findByDoctorIdAndPatientIdOrderByConsultationDateDesc(UUID doctorId, UUID patientId);

    Optional<Consultation> findByAppointmentId(UUID appointmentId);

    long countByDoctorId(UUID doctorId);

    long countByDoctorIdAndStatus(UUID doctorId, String status);

    List<Consultation> findTop10ByDoctorIdOrderByCreatedAtDesc(UUID doctorId);

    @Query("SELECT c FROM Consultation c LEFT JOIN c.patient p LEFT JOIN p.user pu WHERE c.doctor.id = :doctorId AND (" +
           ":search IS NULL OR :search = '' OR " +
           "LOWER(p.patientCode) LIKE LOWER(CONCAT('%', :search, '%')) OR " +
           "LOWER(c.chiefComplaint) LIKE LOWER(CONCAT('%', :search, '%')) OR " +
           "LOWER(COALESCE(c.diagnosis, '')) LIKE LOWER(CONCAT('%', :search, '%')) OR " +
           "LOWER(COALESCE(p.firstName, '')) LIKE LOWER(CONCAT('%', :search, '%')) OR " +
           "LOWER(COALESCE(p.lastName, '')) LIKE LOWER(CONCAT('%', :search, '%')) OR " +
           "(pu IS NOT NULL AND (" +
           "  LOWER(COALESCE(pu.firstName, '')) LIKE LOWER(CONCAT('%', :search, '%')) OR " +
           "  LOWER(COALESCE(pu.lastName, '')) LIKE LOWER(CONCAT('%', :search, '%'))" +
           "))) ORDER BY c.consultationDate DESC")
    List<Consultation> searchDoctorConsultations(@Param("doctorId") UUID doctorId, @Param("search") String search);
}

