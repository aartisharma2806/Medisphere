package com.medisphere.repository;

import com.medisphere.entity.Prescription;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.UUID;

/**
 * Spring Data JPA Repository for Prescription records (`public.prescriptions`).
 */
@Repository
public interface PrescriptionRepository extends JpaRepository<Prescription, UUID> {

    List<Prescription> findByDoctorIdOrderByPrescribedAtDesc(UUID doctorId);

    List<Prescription> findByPatientIdOrderByPrescribedAtDesc(UUID patientId);

    long countByPatientId(UUID patientId);

    long countByPatientIdAndStatus(UUID patientId, String status);

    List<Prescription> findByDoctorIdAndPatientIdOrderByPrescribedAtDesc(UUID doctorId, UUID patientId);

    long countByDoctorId(UUID doctorId);

    long countByDoctorIdAndStatus(UUID doctorId, String status);

    List<Prescription> findTop10ByDoctorIdOrderByPrescribedAtDesc(UUID doctorId);

    @Query("SELECT p FROM Prescription p LEFT JOIN p.patient pat LEFT JOIN pat.user pu WHERE p.doctor.id = :doctorId AND (" +
           ":search IS NULL OR :search = '' OR " +
           "LOWER(p.medicationName) LIKE LOWER(CONCAT('%', :search, '%')) OR " +
           "LOWER(pat.patientCode) LIKE LOWER(CONCAT('%', :search, '%')) OR " +
           "LOWER(COALESCE(pat.firstName, '')) LIKE LOWER(CONCAT('%', :search, '%')) OR " +
           "LOWER(COALESCE(pat.lastName, '')) LIKE LOWER(CONCAT('%', :search, '%')) OR " +
           "(pu IS NOT NULL AND (" +
           "  LOWER(COALESCE(pu.firstName, '')) LIKE LOWER(CONCAT('%', :search, '%')) OR " +
           "  LOWER(COALESCE(pu.lastName, '')) LIKE LOWER(CONCAT('%', :search, '%'))" +
           "))) ORDER BY p.prescribedAt DESC")
    List<Prescription> searchDoctorPrescriptions(@Param("doctorId") UUID doctorId, @Param("search") String search);
}

