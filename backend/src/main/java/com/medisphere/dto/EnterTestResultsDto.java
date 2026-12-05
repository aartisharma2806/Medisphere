package com.medisphere.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

/**
 * DTO for recording diagnostic test results and observations.
 */
public class EnterTestResultsDto {

    @NotBlank(message = "Result summary is required")
    @Size(max = 5000, message = "Result summary must not exceed 5000 characters")
    private String resultSummary;

    @Size(max = 100, message = "Normal range must not exceed 100 characters")
    private String normalRange;

    private Boolean isAbnormal;

    @Size(max = 2000, message = "Technician notes must not exceed 2000 characters")
    private String technicianNotes;

    private Boolean finalizeReport; // If true, sets status to COMPLETED

    public EnterTestResultsDto() {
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

    public Boolean getFinalizeReport() {
        return finalizeReport;
    }

    public void setFinalizeReport(Boolean finalizeReport) {
        this.finalizeReport = finalizeReport;
    }
}

