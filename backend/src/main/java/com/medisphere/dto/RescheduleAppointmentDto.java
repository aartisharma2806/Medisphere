package com.medisphere.dto;

import jakarta.validation.constraints.NotNull;
import java.time.OffsetDateTime;

/**
 * Payload for rescheduling an existing appointment.
 */
public class RescheduleAppointmentDto {

    @NotNull(message = "New scheduled start time is required")
    private OffsetDateTime newStartTime;

    @NotNull(message = "New scheduled end time is required")
    private OffsetDateTime newEndTime;

    private String reason;

    public RescheduleAppointmentDto() {
    }

    public OffsetDateTime getNewStartTime() {
        return newStartTime;
    }

    public void setNewStartTime(OffsetDateTime newStartTime) {
        this.newStartTime = newStartTime;
    }

    public OffsetDateTime getNewEndTime() {
        return newEndTime;
    }

    public void setNewEndTime(OffsetDateTime newEndTime) {
        this.newEndTime = newEndTime;
    }

    public String getReason() {
        return reason;
    }

    public void setReason(String reason) {
        this.reason = reason;
    }
}
