package com.medisphere.dto;

import com.fasterxml.jackson.annotation.JsonIgnore;
import jakarta.validation.constraints.AssertTrue;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

import java.util.UUID;

/**
 * DTO for recording or updating clinical consultation notes.
 */
public class ConsultationRequestDto {

    private UUID appointmentId;
    private UUID patientId;

    @Size(max = 2000, message = "Chief complaint must not exceed 2000 characters")
    private String chiefComplaint;

    @Size(max = 2000, message = "Symptoms must not exceed 2000 characters")
    private String symptoms;

    @Size(max = 2000, message = "Diagnosis must not exceed 2000 characters")
    private String diagnosis;

    @Size(max = 4000, message = "Clinical notes must not exceed 4000 characters")
    private String clinicalNotes;

    @Size(max = 2000, message = "Treatment plan must not exceed 2000 characters")
    private String treatmentPlan;

    @Size(max = 2000, message = "Follow-up instructions must not exceed 2000 characters")
    private String followUpInstructions;

    @Pattern(regexp = "^$|^(?i)(IN_PROGRESS|COMPLETED)$", message = "Consultation status must be IN_PROGRESS or COMPLETED")
    private String status; // "IN_PROGRESS" or "COMPLETED"

    @JsonIgnore
    @AssertTrue(message = "Either patientId or appointmentId must be provided")
    public boolean isPatientOrAppointmentProvided() {
        return patientId != null || appointmentId != null;
    }

    public ConsultationRequestDto() {
    }

    public UUID getAppointmentId() {
        return appointmentId;
    }

    public void setAppointmentId(UUID appointmentId) {
        this.appointmentId = appointmentId;
    }

    public UUID getPatientId() {
        return patientId;
    }

    public void setPatientId(UUID patientId) {
        this.patientId = patientId;
    }

    public String getChiefComplaint() {
        return chiefComplaint;
    }

    public void setChiefComplaint(String chiefComplaint) {
        this.chiefComplaint = chiefComplaint;
    }

    public String getSymptoms() {
        return symptoms;
    }

    public void setSymptoms(String symptoms) {
        this.symptoms = symptoms;
    }

    public String getDiagnosis() {
        return diagnosis;
    }

    public void setDiagnosis(String diagnosis) {
        this.diagnosis = diagnosis;
    }

    public String getClinicalNotes() {
        return clinicalNotes;
    }

    public void setClinicalNotes(String clinicalNotes) {
        this.clinicalNotes = clinicalNotes;
    }

    public String getTreatmentPlan() {
        return treatmentPlan;
    }

    public void setTreatmentPlan(String treatmentPlan) {
        this.treatmentPlan = treatmentPlan;
    }

    public String getFollowUpInstructions() {
        return followUpInstructions;
    }

    public void setFollowUpInstructions(String followUpInstructions) {
        this.followUpInstructions = followUpInstructions;
    }

    public String getStatus() {
        return status;
    }

    public void setStatus(String status) {
        this.status = status;
    }
}

