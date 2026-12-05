package com.medisphere.dto;

import jakarta.validation.constraints.NotNull;

/**
 * Request payload for deactivating or reactivating a staff member's account.
 */
public class UpdateStaffStatusDto {

    @NotNull(message = "Active status flag must be specified")
    private Boolean isActive;

    public UpdateStaffStatusDto() {
    }

    public UpdateStaffStatusDto(Boolean isActive) {
        this.isActive = isActive;
    }

    public Boolean getIsActive() {
        return isActive;
    }

    public void setIsActive(Boolean active) {
        isActive = active;
    }
}
