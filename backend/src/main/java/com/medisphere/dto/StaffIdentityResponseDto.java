package com.medisphere.dto;

import com.medisphere.entity.UserRole;

/**
 * Response payload returning the resolved staff identity for login.
 * Safely resolves a staff member's Staff Login ID or Staff ID to their Supabase registered email.
 */
public class StaffIdentityResponseDto {

    private String email;
    private String staffLoginId;
    private String staffId;
    private UserRole role;
    private String fullName;
    private Boolean isActive;

    public StaffIdentityResponseDto() {
    }

    public StaffIdentityResponseDto(String email, String staffLoginId, String staffId, UserRole role, String fullName, Boolean isActive) {
        this.email = email;
        this.staffLoginId = staffLoginId;
        this.staffId = staffId;
        this.role = role;
        this.fullName = fullName;
        this.isActive = isActive;
    }

    public String getEmail() {
        return email;
    }

    public void setEmail(String email) {
        this.email = email;
    }

    public String getStaffLoginId() {
        return staffLoginId;
    }

    public void setStaffLoginId(String staffLoginId) {
        this.staffLoginId = staffLoginId;
    }

    public String getStaffId() {
        return staffId;
    }

    public void setStaffId(String staffId) {
        this.staffId = staffId;
    }

    public UserRole getRole() {
        return role;
    }

    public void setRole(UserRole role) {
        this.role = role;
    }

    public String getFullName() {
        return fullName;
    }

    public void setFullName(String fullName) {
        this.fullName = fullName;
    }

    public Boolean getIsActive() {
        return isActive;
    }

    public void setIsActive(Boolean isActive) {
        this.isActive = isActive;
    }
}
