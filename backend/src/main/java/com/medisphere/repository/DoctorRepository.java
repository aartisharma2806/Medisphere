package com.medisphere.repository;

import com.medisphere.entity.Doctor;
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
 * Spring Data JPA Repository for Doctor records (`public.doctors`).
 */
@Repository
public interface DoctorRepository extends JpaRepository<Doctor, UUID> {

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("SELECT d FROM Doctor d WHERE d.id = :id")
    Optional<Doctor> findLockedById(@Param("id") UUID id);

    Optional<Doctor> findByUserId(UUID userId);

    boolean existsByUserId(UUID userId);

    Optional<Doctor> findByLicenseNumber(String licenseNumber);

    boolean existsByLicenseNumber(String licenseNumber);

    long countByIsAvailableTrue();

    List<Doctor> findByIsAvailableTrue();

    List<Doctor> findBySpecializationIgnoreCase(String specialization);

    @Query("SELECT d FROM Doctor d JOIN d.user u " +
           "LEFT JOIN Staff s ON s.user.id = u.id " +
           "WHERE u.isActive = true AND u.role = com.medisphere.entity.UserRole.DOCTOR " +
           "AND (s IS NULL OR (s.isActive = true AND s.role = com.medisphere.entity.UserRole.DOCTOR))")
    List<Doctor> findActiveAccountDoctors();

    @Query("SELECT d FROM Doctor d JOIN d.user u " +
           "LEFT JOIN Staff s ON s.user.id = u.id " +
           "WHERE d.isAvailable = true AND u.isActive = true AND u.role = com.medisphere.entity.UserRole.DOCTOR " +
           "AND (s IS NULL OR (s.isActive = true AND s.role = com.medisphere.entity.UserRole.DOCTOR))")
    List<Doctor> findActiveAvailableDoctors();

    @Query("SELECT COUNT(d) FROM Doctor d JOIN d.user u " +
           "LEFT JOIN Staff s ON s.user.id = u.id " +
           "WHERE d.isAvailable = true AND u.isActive = true AND u.role = com.medisphere.entity.UserRole.DOCTOR " +
           "AND (s IS NULL OR (s.isActive = true AND s.role = com.medisphere.entity.UserRole.DOCTOR))")
    long countActiveAvailableDoctors();
}

