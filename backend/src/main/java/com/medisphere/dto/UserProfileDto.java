package com.medisphere.dto;

import com.medisphere.entity.UserRole;
import java.util.UUID;

/**
 * DTO for user profile transfers between client and server.
 */
public class UserProfileDto {

    private UUID id;
    private String email;
    private UserRole role;
    private String firstName;
    private String lastName;
    private String phoneNumber;
    private String avatarUrl;
    private Boolean isActive = true;

    public UserProfileDto() {
    }

    public UserProfileDto(UUID id, String email, UserRole role, String firstName, String lastName, String phoneNumber, String avatarUrl) {
        this(id, email, role, firstName, lastName, phoneNumber, avatarUrl, true);
    }

    public UserProfileDto(UUID id, String email, UserRole role, String firstName, String lastName, String phoneNumber, String avatarUrl, Boolean isActive) {
        this.id = id;
        this.email = email;
        this.role = role;
        this.firstName = firstName;
        this.lastName = lastName;
        this.phoneNumber = phoneNumber;
        this.avatarUrl = avatarUrl;
        this.isActive = isActive != null ? isActive : true;
    }

    public UUID getId() {
        return id;
    }

    public void setId(UUID id) {
        this.id = id;
    }

    public String getEmail() {
        return email;
    }

    public void setEmail(String email) {
        this.email = email;
    }

    public UserRole getRole() {
        return role;
    }

    public void setRole(UserRole role) {
        this.role = role;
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

    public String getPhoneNumber() {
        return phoneNumber;
    }

    public void setPhoneNumber(String phoneNumber) {
        this.phoneNumber = phoneNumber;
    }

    public String getAvatarUrl() {
        return avatarUrl;
    }

    public void setAvatarUrl(String avatarUrl) {
        this.avatarUrl = avatarUrl;
    }

    public Boolean getIsActive() {
        return isActive;
    }

    public void setIsActive(Boolean isActive) {
        this.isActive = isActive;
    }
}
