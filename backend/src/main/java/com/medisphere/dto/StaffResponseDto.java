package com.medisphere.dto;

import com.medisphere.entity.Staff;
import com.medisphere.entity.StaffInvitationStatus;
import com.medisphere.entity.UserRole;

import java.time.OffsetDateTime;
import java.util.UUID;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

/**
 * Standard Response DTO representing hospital staff records.
 * Protects sensitive internal information while exposing management metadata.
 */
public class StaffResponseDto {

    private UUID id;
    private UUID userId;
    private String staffId;
    private String staffLoginId;
    private String fullName;
    private String firstName;
    private String lastName;
    private String email;          // Official Login Email
    private String personalEmail;  // Contact / Invitation Email
    private String phoneNumber;
    private String department;
    private String specialization;
    private UserRole role;
    private StaffInvitationStatus invitationStatus;
    private Boolean isActive;
    private OffsetDateTime invitedAt;
    private OffsetDateTime activatedAt;
    private OffsetDateTime createdAt;
    private String joiningDate;
    private String invitationDeliveryNote;
    private String notes;

    public StaffResponseDto() {
    }

    public static StaffResponseDto fromEntity(Staff staff) {
        StaffResponseDto dto = new StaffResponseDto();
        dto.setId(staff.getId());
        dto.setStaffId(staff.getStaffId());
        dto.setStaffLoginId(staff.getStaffLoginId());
        dto.setDepartment(staff.getDepartment());
        dto.setRole(staff.getRole());
        dto.setInvitationStatus(staff.getInvitationStatus());
        dto.setIsActive(staff.getIsActive());
        dto.setInvitedAt(staff.getInvitedAt());
        dto.setActivatedAt(staff.getActivatedAt());
        dto.setCreatedAt(staff.getCreatedAt());
        dto.setJoiningDate(staff.getCreatedAt() != null ? staff.getCreatedAt().toLocalDate().toString() : "");
        dto.setNotes(staff.getNotes());

        if (staff.getUser() != null) {
            dto.setUserId(staff.getUser().getId());
            dto.setFirstName(staff.getUser().getFirstName());
            dto.setLastName(staff.getUser().getLastName());
            dto.setFullName((staff.getUser().getFirstName() + " " + (staff.getUser().getLastName() != null ? staff.getUser().getLastName() : "")).trim());
            dto.setEmail(staff.getUser().getEmail());
            dto.setPhoneNumber(staff.getUser().getPhoneNumber());
        }

        // Parse personal email and specialization from metadata notes if present
        if (staff.getNotes() != null) {
            Pattern emailPattern = Pattern.compile("Personal Email:\\s*([^|;]+)");
            Matcher emailMatcher = emailPattern.matcher(staff.getNotes());
            if (emailMatcher.find()) {
                dto.setPersonalEmail(emailMatcher.group(1).trim());
            }

            Pattern specPattern = Pattern.compile("Specialization:\\s*([^|;]+)");
            Matcher specMatcher = specPattern.matcher(staff.getNotes());
            if (specMatcher.find()) {
                dto.setSpecialization(specMatcher.group(1).trim());
            }
        }

        // If personal email was extracted from notes, ensure getEmail() points to personal contact email
        if (dto.getPersonalEmail() != null && !dto.getPersonalEmail().isBlank()) {
            dto.setEmail(dto.getPersonalEmail());
        } else {
            dto.setPersonalEmail(dto.getEmail());
        }

        // Fallback for specialization
        if (dto.getSpecialization() == null || dto.getSpecialization().isBlank()) {
            dto.setSpecialization(staff.getDepartment());
        }

        return dto;
    }

    // Getters and Setters

    public UUID getId() {
        return id;
    }

    public void setId(UUID id) {
        this.id = id;
    }

    public UUID getUserId() {
        return userId;
    }

    public void setUserId(UUID userId) {
        this.userId = userId;
    }

    public String getStaffId() {
        return staffId;
    }

    public void setStaffId(String staffId) {
        this.staffId = staffId;
    }

    public String getStaffLoginId() {
        return staffLoginId;
    }

    public void setStaffLoginId(String staffLoginId) {
        this.staffLoginId = staffLoginId;
    }

    public String getFullName() {
        return fullName;
    }

    public void setFullName(String fullName) {
        this.fullName = fullName;
    }

    public String getFirstName() {
        return firstName;
    }

    public void setFirstName(String firstName) {
        this.firstName = firstName;
    }

    public String getLastName() {
        return lastName;
    }

    public void setLastName(String lastName) {
        this.lastName = lastName;
    }

    public String getEmail() {
        return email;
    }

    public void setEmail(String email) {
        this.email = email;
    }

    public String getPersonalEmail() {
        return personalEmail;
    }

    public void setPersonalEmail(String personalEmail) {
        this.personalEmail = personalEmail;
    }

    public String getPhoneNumber() {
        return phoneNumber;
    }

    public void setPhoneNumber(String phoneNumber) {
        this.phoneNumber = phoneNumber;
    }

    public String getDepartment() {
        return department;
    }

    public void setDepartment(String department) {
        this.department = department;
    }

    public String getSpecialization() {
        return specialization;
    }

    public void setSpecialization(String specialization) {
        this.specialization = specialization;
    }

    public UserRole getRole() {
        return role;
    }

    public void setRole(UserRole role) {
        this.role = role;
    }

    public StaffInvitationStatus getInvitationStatus() {
        return invitationStatus;
    }

    public void setInvitationStatus(StaffInvitationStatus invitationStatus) {
        this.invitationStatus = invitationStatus;
    }

    public Boolean getIsActive() {
        return isActive;
    }

    public void setIsActive(Boolean active) {
        isActive = active;
    }

    public OffsetDateTime getInvitedAt() {
        return invitedAt;
    }

    public void setInvitedAt(OffsetDateTime invitedAt) {
        this.invitedAt = invitedAt;
    }

    public OffsetDateTime getActivatedAt() {
        return activatedAt;
    }

    public void setActivatedAt(OffsetDateTime activatedAt) {
        this.activatedAt = activatedAt;
    }

    public OffsetDateTime getCreatedAt() {
        return createdAt;
    }

    public void setCreatedAt(OffsetDateTime createdAt) {
        this.createdAt = createdAt;
    }

    public String getJoiningDate() {
        return joiningDate;
    }

    public void setJoiningDate(String joiningDate) {
        this.joiningDate = joiningDate;
    }

    public String getInvitationDeliveryNote() {
        return invitationDeliveryNote;
    }

    public void setInvitationDeliveryNote(String invitationDeliveryNote) {
        this.invitationDeliveryNote = invitationDeliveryNote;
    }

    public String getNotes() {
        return notes;
    }

    public void setNotes(String notes) {
        this.notes = notes;
    }
}
