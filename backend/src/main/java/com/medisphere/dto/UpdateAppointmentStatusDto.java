package com.medisphere.dto;

import jakarta.validation.constraints.NotBlank;

/**
 * Payload for updating appointment queue status (e.g. CHECKED_IN, WAITING, IN_PROGRESS, COMPLETED, CANCELLED).
 */
public class UpdateAppointmentStatusDto {

    @NotBlank(message = "Status is required")
    private String status;

    public UpdateAppointmentStatusDto() {
    }

    public String getStatus() {
        return status;
    }

    public void setStatus(String status) {
        this.status = status;
    }
}
