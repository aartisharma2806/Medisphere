package com.medisphere.dto;

import jakarta.validation.constraints.NotBlank;

/**
 * Request payload for resolving a Staff Login ID or Staff ID to their Supabase Auth email.
 */
public class ResolveStaffIdentityRequestDto {

    @NotBlank(message = "Staff Login ID or Email is required")
    private String identifier;

    public ResolveStaffIdentityRequestDto() {
    }

    public ResolveStaffIdentityRequestDto(String identifier) {
        this.identifier = identifier;
    }

    public String getIdentifier() {
        return identifier;
    }

    public void setIdentifier(String identifier) {
        this.identifier = identifier;
    }
}
