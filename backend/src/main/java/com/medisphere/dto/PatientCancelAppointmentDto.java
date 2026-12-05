package com.medisphere.dto;

import jakarta.validation.constraints.Size;

/**
 * Request body for patient self-service appointment cancellation.
 */
public class PatientCancelAppointmentDto {

    @Size(max = 300, message = "Cancellation reason must not exceed 300 characters")
    private String reason;

    public PatientCancelAppointmentDto() {
    }

    public PatientCancelAppointmentDto(String reason) {
        this.reason = reason;
    }

    public String getReason() {
        return reason;
    }

    public void setReason(String reason) {
        this.reason = reason;
    }
}

