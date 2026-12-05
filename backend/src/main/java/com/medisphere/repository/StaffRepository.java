package com.medisphere.repository;

import com.medisphere.entity.Staff;
import com.medisphere.entity.StaffInvitationStatus;
import com.medisphere.entity.UserRole;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

/**
 * Spring Data JPA Repository for Staff entities.
 */
@Repository
public interface StaffRepository extends JpaRepository<Staff, UUID> {

    boolean existsByStaffId(String staffId);

    Optional<Staff> findByStaffId(String staffId);

    Optional<Staff> findByStaffIdIgnoreCase(String staffId);

    boolean existsByStaffLoginId(String staffLoginId);

    @Query("SELECT s FROM Staff s WHERE LOWER(COALESCE(s.notes, '')) LIKE LOWER(CONCAT('%Personal Email: ', :email, '%'))")
    List<Staff> findByPersonalEmailInNotes(@Param("email") String email);

    Optional<Staff> findByStaffLoginId(String staffLoginId);

    Optional<Staff> findByStaffLoginIdIgnoreCase(String staffLoginId);

    Optional<Staff> findByUserId(UUID userId);

    boolean existsByUserId(UUID userId);

    List<Staff> findByRole(UserRole role);

    @Query("SELECT s FROM Staff s JOIN s.user u WHERE " +
           "(:role IS NULL OR s.role = :role) AND " +
           "(:isActive IS NULL OR s.isActive = :isActive) AND " +
           "(:status IS NULL OR s.invitationStatus = :status) AND " +
           "(:search IS NULL OR :search = '' OR " +
           "LOWER(s.staffId) LIKE LOWER(CONCAT('%', :search, '%')) OR " +
           "LOWER(COALESCE(s.staffLoginId, '')) LIKE LOWER(CONCAT('%', :search, '%')) OR " +
           "LOWER(s.department) LIKE LOWER(CONCAT('%', :search, '%')) OR " +
           "LOWER(u.firstName) LIKE LOWER(CONCAT('%', :search, '%')) OR " +
           "LOWER(u.lastName) LIKE LOWER(CONCAT('%', :search, '%')) OR " +
           "LOWER(u.email) LIKE LOWER(CONCAT('%', :search, '%')))")
    List<Staff> searchStaff(
            @Param("role") UserRole role,
            @Param("isActive") Boolean isActive,
            @Param("status") StaffInvitationStatus status,
            @Param("search") String search);

    long countByRole(UserRole role);

    long countByIsActive(Boolean isActive);

    long countByInvitationStatus(StaffInvitationStatus status);

    List<Staff> findByInvitationStatus(StaffInvitationStatus status);

    List<Staff> findTop10ByOrderByCreatedAtDesc();
}
