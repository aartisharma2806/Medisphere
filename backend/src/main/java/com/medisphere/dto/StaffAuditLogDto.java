package com.medisphere.dto;

import java.time.OffsetDateTime;
import java.util.UUID;

/**
 * DTO representing an administrative audit log entry for staff operations.
 */
public class StaffAuditLogDto {

    private UUID id;
    private String staffId;
    private String staffName;
    private String action;
    private String details;
    private String performedBy;
    private OffsetDateTime timestamp;

    public StaffAuditLogDto() {
    }

    public StaffAuditLogDto(String staffId, String staffName, String action, String details, String performedBy) {
        this.id = UUID.randomUUID();
        this.staffId = staffId;
        this.staffName = staffName;
        this.action = action;
        this.details = details;
        this.performedBy = performedBy != null ? performedBy : "Receptionist (Operations Desk)";
        this.timestamp = OffsetDateTime.now();
    }

    public UUID getId() {
        return id;
    }

    public void setId(UUID id) {
        this.id = id;
    }

    public String getStaffId() {
        return staffId;
    }

    public void setStaffId(String staffId) {
        this.staffId = staffId;
    }

    public String getStaffName() {
        return staffName;
    }

    public void setStaffName(String staffName) {
        this.staffName = staffName;
    }

    public String getAction() {
        return action;
    }

    public void setAction(String action) {
        this.action = action;
    }

    public String getDetails() {
        return details;
    }

    public void setDetails(String details) {
        this.details = details;
    }

    public String getPerformedBy() {
        return performedBy;
    }

    public void setPerformedBy(String performedBy) {
        this.performedBy = performedBy;
    }

    public OffsetDateTime getTimestamp() {
        return timestamp;
    }

    public void setTimestamp(OffsetDateTime timestamp) {
        this.timestamp = timestamp;
    }
}
