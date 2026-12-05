package com.medisphere.repository;

import com.medisphere.entity.Patient;
import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

/**
 * Spring Data JPA Repository for Patient records (`public.patients`).
 */
@Repository
public interface PatientRepository extends JpaRepository<Patient, UUID> {

    Optional<Patient> findByUserId(UUID userId);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("SELECT p FROM Patient p WHERE p.user.id = :userId")
    Optional<Patient> findLockedByUserId(@Param("userId") UUID userId);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("SELECT p FROM Patient p WHERE p.id = :id")
    Optional<Patient> findLockedById(@Param("id") UUID id);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("SELECT p FROM Patient p WHERE p.user IS NULL AND LOWER(p.contactEmail) = LOWER(:email)")
    List<Patient> findLockedUnlinkedByContactEmail(@Param("email") String email);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("SELECT p FROM Patient p WHERE UPPER(p.patientCode) = UPPER(:patientCode)")
    Optional<Patient> findLockedByPatientCode(@Param("patientCode") String patientCode);

    Optional<Patient> findByPatientCode(String patientCode);

    boolean existsByPatientCode(String patientCode);

    boolean existsByContactEmailIgnoreCase(String contactEmail);

    @Query("SELECT DISTINCT p FROM Patient p LEFT JOIN p.user pu WHERE " +
           "LOWER(p.patientCode) LIKE LOWER(CONCAT('%', :query, '%')) OR " +
           "LOWER(COALESCE(p.firstName, '')) LIKE LOWER(CONCAT('%', :query, '%')) OR " +
           "LOWER(COALESCE(p.lastName, '')) LIKE LOWER(CONCAT('%', :query, '%')) OR " +
           "LOWER(COALESCE(p.contactEmail, '')) LIKE LOWER(CONCAT('%', :query, '%')) OR " +
           "LOWER(COALESCE(p.phoneNumber, '')) LIKE LOWER(CONCAT('%', :query, '%')) OR " +
           "(pu IS NOT NULL AND (" +
           "  LOWER(COALESCE(pu.firstName, '')) LIKE LOWER(CONCAT('%', :query, '%')) OR " +
           "  LOWER(COALESCE(pu.lastName, '')) LIKE LOWER(CONCAT('%', :query, '%')) OR " +
           "  LOWER(COALESCE(pu.email, '')) LIKE LOWER(CONCAT('%', :query, '%')) OR " +
           "  LOWER(COALESCE(pu.phoneNumber, '')) LIKE LOWER(CONCAT('%', :query, '%'))" +
           "))")
    List<Patient> searchPatients(@Param("query") String query);

    @Query("SELECT DISTINCT p FROM Patient p LEFT JOIN p.user pu WHERE " +
           "(:email IS NOT NULL AND :email <> '' AND (" +
           "  (pu IS NOT NULL AND LOWER(pu.email) = LOWER(:email)) OR " +
           "  LOWER(COALESCE(p.contactEmail, '')) = LOWER(:email)" +
           ")) OR " +
           "(:phone IS NOT NULL AND :phone <> '' AND (" +
           "  (pu IS NOT NULL AND pu.phoneNumber = :phone) OR " +
           "  p.phoneNumber = :phone" +
           "))")
    List<Patient> findDuplicates(@Param("email") String email, @Param("phone") String phone);

    @Query("SELECT DISTINCT p FROM Appointment a JOIN a.patient p LEFT JOIN p.user pu WHERE a.doctor.id = :doctorId AND (" +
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
    List<Patient> findPatientsByDoctorId(@Param("doctorId") UUID doctorId, @Param("search") String search);

    @Query("SELECT COUNT(DISTINCT a.patient.id) FROM Appointment a WHERE a.doctor.id = :doctorId")
    long countDistinctPatientsByDoctorId(@Param("doctorId") UUID doctorId);
}

