package com.medisphere.dto;

import com.medisphere.entity.LabReport;
import com.medisphere.entity.Patient;
import com.medisphere.entity.User;

import java.time.OffsetDateTime;
import java.util.UUID;

/**
 * DTO representing laboratory diagnostic reports and specimen test results.
 */
public class LabReportResponseDto {

    private UUID id;
    private UUID patientId;
    private String patientCode;
    private String patientName;
    private String patientGender;
    private String patientPhone;
    private UUID doctorId;
    private String doctorName;
    private String testName;
    private String category;
    private String status;
    private String priority;
    private String specimenType;
    private String sampleBarcode;
    private String sampleStatus;
    private OffsetDateTime sampleCollectedAt;
    private String sampleCollectedBy;
    private String sampleRejectionReason;
    private String resultSummary;
    private String normalRange;
    private Boolean isAbnormal;
    private String technicianNotes;
    private OffsetDateTime orderedAt;
    private OffsetDateTime completedAt;
    private String finalizedBy;
    private OffsetDateTime finalizedAt;
    private String notes;

    public LabReportResponseDto() {
    }

    public static LabReportResponseDto fromEntity(LabReport l) {
        LabReportResponseDto dto = new LabReportResponseDto();
        dto.setId(l.getId());
        if (l.getPatient() != null) {
            Patient p = l.getPatient();
            dto.setPatientId(p.getId());
            dto.setPatientCode(p.getPatientCode());
            dto.setPatientGender(p.getGender());
            String fullName = p.getEffectiveFullName();
            dto.setPatientName("Unknown Patient".equals(fullName) ? "Patient " + p.getPatientCode() : fullName);
            dto.setPatientPhone(p.getEffectivePhoneNumber());
        }
        if (l.getDoctor() != null) {
            dto.setDoctorId(l.getDoctor().getId());
            if (l.getDoctor().getUser() != null) {
                User u = l.getDoctor().getUser();
                dto.setDoctorName("Dr. " + (u.getFirstName() + " " + (u.getLastName() != null ? u.getLastName() : "")).trim());
            }
        }
        dto.setTestName(l.getTestName());
        dto.setCategory(l.getCategory());
        dto.setStatus(l.getStatus());
        dto.setPriority(l.getPriority() != null ? l.getPriority() : "ROUTINE");
        dto.setSpecimenType(l.getSpecimenType() != null ? l.getSpecimenType() : "Blood");
        dto.setSampleBarcode(l.getSampleBarcode());
        dto.setSampleStatus(l.getSampleStatus() != null ? l.getSampleStatus() : "PENDING_COLLECTION");
        dto.setSampleCollectedAt(l.getSampleCollectedAt());
        dto.setSampleCollectedBy(l.getSampleCollectedBy());
        dto.setSampleRejectionReason(l.getSampleRejectionReason());
        dto.setResultSummary(l.getResultSummary());
        dto.setNormalRange(l.getNormalRange());
        dto.setIsAbnormal(l.getIsAbnormal() != null ? l.getIsAbnormal() : false);
        dto.setTechnicianNotes(l.getTechnicianNotes());
        dto.setOrderedAt(l.getOrderedAt());
        dto.setCompletedAt(l.getCompletedAt());
        dto.setFinalizedBy(l.getFinalizedBy());
        dto.setFinalizedAt(l.getFinalizedAt());
        dto.setNotes(l.getNotes());
        return dto;
    }

    public UUID getId() {
        return id;
    }

    public void setId(UUID id) {
        this.id = id;
    }

    public UUID getPatientId() {
        return patientId;
    }

    public void setPatientId(UUID patientId) {
        this.patientId = patientId;
    }

    public String getPatientCode() {
        return patientCode;
    }

    public void setPatientCode(String patientCode) {
        this.patientCode = patientCode;
    }

    public String getPatientName() {
        return patientName;
    }

    public void setPatientName(String patientName) {
        this.patientName = patientName;
    }

    public String getPatientGender() {
        return patientGender;
    }

    public void setPatientGender(String patientGender) {
        this.patientGender = patientGender;
    }

    public String getPatientPhone() {
        return patientPhone;
    }

    public void setPatientPhone(String patientPhone) {
        this.patientPhone = patientPhone;
    }

    public UUID getDoctorId() {
        return doctorId;
    }

    public void setDoctorId(UUID doctorId) {
        this.doctorId = doctorId;
    }

    public String getDoctorName() {
        return doctorName;
    }

    public void setDoctorName(String doctorName) {
        this.doctorName = doctorName;
    }

    public String getTestName() {
        return testName;
    }

    public void setTestName(String testName) {
        this.testName = testName;
    }

    public String getCategory() {
        return category;
    }

    public void setCategory(String category) {
        this.category = category;
    }

    public String getStatus() {
        return status;
    }

    public void setStatus(String status) {
        this.status = status;
    }

    public String getPriority() {
        return priority;
    }

    public void setPriority(String priority) {
        this.priority = priority;
    }

    public String getSpecimenType() {
        return specimenType;
    }

    public void setSpecimenType(String specimenType) {
        this.specimenType = specimenType;
    }

    public String getSampleBarcode() {
        return sampleBarcode;
    }

    public void setSampleBarcode(String sampleBarcode) {
        this.sampleBarcode = sampleBarcode;
    }

    public String getSampleStatus() {
        return sampleStatus;
    }

    public void setSampleStatus(String sampleStatus) {
        this.sampleStatus = sampleStatus;
    }

    public OffsetDateTime getSampleCollectedAt() {
        return sampleCollectedAt;
    }

    public void setSampleCollectedAt(OffsetDateTime sampleCollectedAt) {
        this.sampleCollectedAt = sampleCollectedAt;
    }

    public String getSampleCollectedBy() {
        return sampleCollectedBy;
    }

    public void setSampleCollectedBy(String sampleCollectedBy) {
        this.sampleCollectedBy = sampleCollectedBy;
    }

    public String getSampleRejectionReason() {
        return sampleRejectionReason;
    }

    public void setSampleRejectionReason(String sampleRejectionReason) {
        this.sampleRejectionReason = sampleRejectionReason;
    }

    public String getResultSummary() {
        return resultSummary;
    }

    public void setResultSummary(String resultSummary) {
        this.resultSummary = resultSummary;
    }

    public String getNormalRange() {
        return normalRange;
    }

    public void setNormalRange(String normalRange) {
        this.normalRange = normalRange;
    }

    public Boolean getIsAbnormal() {
        return isAbnormal;
    }

    public void setIsAbnormal(Boolean abnormal) {
        isAbnormal = abnormal;
    }

    public String getTechnicianNotes() {
        return technicianNotes;
    }

    public void setTechnicianNotes(String technicianNotes) {
        this.technicianNotes = technicianNotes;
    }

    public OffsetDateTime getOrderedAt() {
        return orderedAt;
    }

    public void setOrderedAt(OffsetDateTime orderedAt) {
        this.orderedAt = orderedAt;
    }

    public OffsetDateTime getCompletedAt() {
        return completedAt;
    }

    public void setCompletedAt(OffsetDateTime completedAt) {
        this.completedAt = completedAt;
    }

    public String getFinalizedBy() {
        return finalizedBy;
    }

    public void setFinalizedBy(String finalizedBy) {
        this.finalizedBy = finalizedBy;
    }

    public OffsetDateTime getFinalizedAt() {
        return finalizedAt;
    }

    public void setFinalizedAt(OffsetDateTime finalizedAt) {
        this.finalizedAt = finalizedAt;
    }

    public String getNotes() {
        return notes;
    }

    public void setNotes(String notes) {
        this.notes = notes;
    }
}
