package com.medisphere.dto;

import java.time.OffsetDateTime;
import java.util.UUID;

/**
 * Notification alert DTO for clinical doctor notifications.
 */
public class DoctorNotificationDto {

    private UUID id;
    private String title;
    private String message;
    private String severity; // INFO, WARNING, SUCCESS, DANGER
    private String type; // APPOINTMENT, LAB_RESULT, CONSULTATION
    private OffsetDateTime timestamp;
    private boolean read;

    public DoctorNotificationDto() {
    }

    public DoctorNotificationDto(UUID id, String title, String message, String severity, String type, OffsetDateTime timestamp, boolean read) {
        this.id = id;
        this.title = title;
        this.message = message;
        this.severity = severity;
        this.type = type;
        this.timestamp = timestamp;
        this.read = read;
    }

    public UUID getId() {
        return id;
    }

    public void setId(UUID id) {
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

    public String getSeverity() {
        return severity;
    }

    public void setSeverity(String severity) {
        this.severity = severity;
    }

    public String getType() {
        return type;
    }

    public void setType(String type) {
        this.type = type;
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

