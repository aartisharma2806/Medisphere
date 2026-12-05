package com.medisphere.dto;

import jakarta.validation.constraints.Size;

import java.time.LocalDate;
import java.time.OffsetDateTime;

/**
 * Payload for patient self-service appointment rescheduling.
 * Supports selecting a target date and 30-minute consultation slot time (e.g., "10:00 AM")
 * or providing explicit ISO timestamps (`newStartTime`, `newEndTime`).
 */
public class PatientRescheduleAppointmentDto {

    private LocalDate appointmentDate;
    private String appointmentTime;
    private OffsetDateTime newStartTime;
    private OffsetDateTime newEndTime;

    @Size(max = 300, message = "Reschedule reason must not exceed 300 characters")
    private String reason;

    public PatientRescheduleAppointmentDto() {
    }

    public PatientRescheduleAppointmentDto(LocalDate appointmentDate, String appointmentTime, String reason) {
        this.appointmentDate = appointmentDate;
        this.appointmentTime = appointmentTime;
        this.reason = reason;
    }

    public LocalDate getAppointmentDate() {
        return appointmentDate;
    }

    public void setAppointmentDate(LocalDate appointmentDate) {
        this.appointmentDate = appointmentDate;
    }

    public String getAppointmentTime() {
        return appointmentTime;
    }

    public void setAppointmentTime(String appointmentTime) {
        this.appointmentTime = appointmentTime;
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

