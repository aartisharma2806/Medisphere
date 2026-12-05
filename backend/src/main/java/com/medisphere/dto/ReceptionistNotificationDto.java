package com.medisphere.dto;

import java.time.OffsetDateTime;

/**
 * Real-time operational notification DTO for Reception Desk alert center.
 */
public class ReceptionistNotificationDto {

    private String id;
    private String title;
    private String message;
    private String type;     // NEW_APPOINTMENT, CANCELLED_APPOINTMENT, RESCHEDULED, LONG_WAIT, DOCTOR_UNAVAILABLE, BILLING_UPDATE
    private String severity; // INFO, WARNING, SUCCESS, DANGER
    private OffsetDateTime timestamp;
    private boolean read;

    public ReceptionistNotificationDto() {
    }

    public ReceptionistNotificationDto(
            String id,
            String title,
            String message,
            String type,
            String severity,
            OffsetDateTime timestamp,
            boolean read) {
        this.id = id;
        this.title = title;
        this.message = message;
        this.type = type;
        this.severity = severity;
        this.timestamp = timestamp;
        this.read = read;
    }

    public String getId() {
        return id;
    }

    public void setId(String id) {
        this.id = id;
    }

    public String getTitle() {
        return title;
    }

    public void setTitle(String title) {
        this.title = title;
    }

    public String getMessage() {
        return message;
    }

    public void setMessage(String message) {
        this.message = message;
    }

    public String getType() {
        return type;
    }

    public void setType(String type) {
        this.type = type;
    }

    public String getSeverity() {
        return severity;
    }

    public void setSeverity(String severity) {
        this.severity = severity;
    }

    public OffsetDateTime getTimestamp() {
        return timestamp;
    }

    public void setTimestamp(OffsetDateTime timestamp) {
        this.timestamp = timestamp;
    }

    public boolean isRead() {
        return read;
    }

    public void setRead(boolean read) {
        this.read = read;
    }
}
