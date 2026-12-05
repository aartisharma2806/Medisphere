package com.medisphere.repository;

import com.medisphere.entity.LabReport;
import com.medisphere.entity.Patient;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.time.OffsetDateTime;
import java.util.List;
import java.util.UUID;

/**
 * Spring Data JPA Repository for LabReport records (`public.lab_reports`).
 */
@Repository
public interface LabReportRepository extends JpaRepository<LabReport, UUID> {

    List<LabReport> findByDoctorIdOrderByOrderedAtDesc(UUID doctorId);

    List<LabReport> findByPatientIdOrderByOrderedAtDesc(UUID patientId);

    long countByPatientId(UUID patientId);

    long countByPatientIdAndStatus(UUID patientId, String status);

    long countByPatientIdAndStatusIn(UUID patientId, java.util.Collection<String> statuses);

    List<LabReport> findByDoctorIdAndPatientIdOrderByOrderedAtDesc(UUID doctorId, UUID patientId);

    long countByDoctorIdAndStatus(UUID doctorId, String status);

    List<LabReport> findByDoctorIdAndStatusOrderByOrderedAtDesc(UUID doctorId, String status);

    List<LabReport> findTop10ByDoctorIdOrderByOrderedAtDesc(UUID doctorId);

    // Laboratory Operations Counts
    long countBySampleStatus(String sampleStatus);

    long countByStatus(String status);

    long countByIsAbnormalTrue();

    long countByOrderedAtBetween(OffsetDateTime start, OffsetDateTime end);

    // Laboratory Operations Queries
    List<LabReport> findBySampleStatusOrderByOrderedAtDesc(String sampleStatus);

    List<LabReport> findByStatusOrderByOrderedAtDesc(String status);

    List<LabReport> findByStatusOrderByCompletedAtDesc(String status);

    List<LabReport> findTop10ByOrderByOrderedAtDesc();

    List<LabReport> findTop10ByStatusOrderByCompletedAtDesc(String status);

    List<LabReport> findByOrderedAtBetweenOrderByOrderedAtDesc(OffsetDateTime start, OffsetDateTime end);

    @Query("SELECT l FROM LabReport l LEFT JOIN l.patient p LEFT JOIN p.user pu LEFT JOIN l.doctor d LEFT JOIN d.user du WHERE (" +
           ":status IS NULL OR :status = '' OR l.status = :status) AND (" +
           ":category IS NULL OR :category = '' OR LOWER(l.category) = LOWER(:category)) AND (" +
           ":search IS NULL OR :search = '' OR " +
           "LOWER(l.testName) LIKE LOWER(CONCAT('%', :search, '%')) OR " +
           "LOWER(COALESCE(l.sampleBarcode, '')) LIKE LOWER(CONCAT('%', :search, '%')) OR " +
           "LOWER(p.patientCode) LIKE LOWER(CONCAT('%', :search, '%')) OR " +
           "LOWER(COALESCE(p.firstName, '')) LIKE LOWER(CONCAT('%', :search, '%')) OR " +
           "LOWER(COALESCE(p.lastName, '')) LIKE LOWER(CONCAT('%', :search, '%')) OR " +
           "LOWER(COALESCE(p.phoneNumber, '')) LIKE LOWER(CONCAT('%', :search, '%')) OR " +
           "(pu IS NOT NULL AND (" +
           "  LOWER(COALESCE(pu.firstName, '')) LIKE LOWER(CONCAT('%', :search, '%')) OR " +
           "  LOWER(COALESCE(pu.lastName, '')) LIKE LOWER(CONCAT('%', :search, '%')) OR " +
           "  LOWER(COALESCE(pu.phoneNumber, '')) LIKE LOWER(CONCAT('%', :search, '%'))" +
           ")) OR " +
           "(du IS NOT NULL AND (" +
           "  LOWER(COALESCE(du.firstName, '')) LIKE LOWER(CONCAT('%', :search, '%')) OR " +
           "  LOWER(COALESCE(du.lastName, '')) LIKE LOWER(CONCAT('%', :search, '%'))" +
           "))) ORDER BY l.orderedAt DESC")
    List<LabReport> searchAllLabReports(
            @Param("status") String status,
            @Param("category") String category,
            @Param("search") String search);

    @Query("SELECT l FROM LabReport l LEFT JOIN l.patient p LEFT JOIN p.user pu WHERE l.doctor.id = :doctorId AND (" +
           ":status IS NULL OR :status = '' OR l.status = :status) AND (" +
           ":search IS NULL OR :search = '' OR " +
           "LOWER(l.testName) LIKE LOWER(CONCAT('%', :search, '%')) OR " +
           "LOWER(p.patientCode) LIKE LOWER(CONCAT('%', :search, '%')) OR " +
           "LOWER(COALESCE(p.firstName, '')) LIKE LOWER(CONCAT('%', :search, '%')) OR " +
           "LOWER(COALESCE(p.lastName, '')) LIKE LOWER(CONCAT('%', :search, '%')) OR " +
           "(pu IS NOT NULL AND (" +
           "  LOWER(COALESCE(pu.firstName, '')) LIKE LOWER(CONCAT('%', :search, '%')) OR " +
           "  LOWER(COALESCE(pu.lastName, '')) LIKE LOWER(CONCAT('%', :search, '%'))" +
           "))) ORDER BY l.orderedAt DESC")
    List<LabReport> searchDoctorLabReports(
            @Param("doctorId") UUID doctorId,
            @Param("status") String status,
            @Param("search") String search);

    @Query("SELECT DISTINCT p FROM LabReport l JOIN l.patient p LEFT JOIN p.user pu WHERE (" +
           ":search IS NULL OR :search = '' OR " +
           "LOWER(p.patientCode) LIKE LOWER(CONCAT('%', :search, '%')) OR " +
           "LOWER(COALESCE(p.firstName, '')) LIKE LOWER(CONCAT('%', :search, '%')) OR " +
           "LOWER(COALESCE(p.lastName, '')) LIKE LOWER(CONCAT('%', :search, '%')) OR " +
           "LOWER(COALESCE(p.phoneNumber, '')) LIKE LOWER(CONCAT('%', :search, '%')) OR " +
           "(pu IS NOT NULL AND (" +
           "  LOWER(COALESCE(pu.firstName, '')) LIKE LOWER(CONCAT('%', :search, '%')) OR " +
           "  LOWER(COALESCE(pu.lastName, '')) LIKE LOWER(CONCAT('%', :search, '%')) OR " +
           "  LOWER(COALESCE(pu.phoneNumber, '')) LIKE LOWER(CONCAT('%', :search, '%'))" +
           ")))")
    List<Patient> findDistinctPatientsWithLabReports(@Param("search") String search);
}
