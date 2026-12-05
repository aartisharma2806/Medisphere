package com.medisphere.dto;

import com.medisphere.entity.Consultation;
import com.medisphere.entity.Doctor;
import com.medisphere.entity.User;

import java.time.OffsetDateTime;
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;

/**
 * Patient-permitted Electronic Health Record DTO mapped from persisted Consultation encounters.
 * Intentionally excludes doctor-only internal `clinicalNotes` and sensitive physician PII.
 */
public class PatientMedicalRecordDto {

    private UUID id;
    private String recordCode;
    private UUID appointmentId;
    private String appointmentNumber;
    private UUID doctorId;
    private String doctorName;
    private String doctorSpecialization;
    private OffsetDateTime consultationDate;
    private String status;
    private String diagnosis;
    private String chiefComplaint;
    private String symptoms;
    private String treatmentPlan;
    private String consultationSummary;
    private String followUpInstructions;
    private OffsetDateTime createdAt;

    public PatientMedicalRecordDto() {
    }

    public static PatientMedicalRecordDto fromEntity(Consultation c) {
        if (c == null) {
            return null;
        }
        PatientMedicalRecordDto dto = new PatientMedicalRecordDto();
        dto.setId(c.getId());
        if (c.getId() != null) {
            dto.setRecordCode("REC-" + c.getId().toString().substring(0, 8).toUpperCase());
        }
        if (c.getAppointment() != null) {
            dto.setAppointmentId(c.getAppointment().getId());
            dto.setAppointmentNumber(c.getAppointment().getAppointmentNumber());
        }
        if (c.getDoctor() != null) {
            Doctor d = c.getDoctor();
            dto.setDoctorId(d.getId());
            dto.setDoctorSpecialization(d.getSpecialization());
            if (d.getUser() != null) {
                User u = d.getUser();
                dto.setDoctorName("Dr. " + (u.getFirstName() + " " + (u.getLastName() != null ? u.getLastName() : "")).trim());
            } else {
                dto.setDoctorName("Dr. Practitioner");
            }
        }
        dto.setConsultationDate(c.getConsultationDate());
        dto.setStatus(c.getStatus());
        dto.setDiagnosis(c.getDiagnosis());
        dto.setChiefComplaint(c.getChiefComplaint());
        dto.setSymptoms(c.getSymptoms());
        dto.setTreatmentPlan(c.getTreatmentPlan());
        dto.setFollowUpInstructions(c.getFollowUpInstructions());
        dto.setCreatedAt(c.getCreatedAt());
        dto.setConsultationSummary(buildPermittedSummary(c));
        return dto;
    }

    private static String buildPermittedSummary(Consultation c) {
        List<String> parts = new ArrayList<>();
        if (c.getChiefComplaint() != null && !c.getChiefComplaint().trim().isBlank()) {
            parts.add("Presenting Complaint: " + c.getChiefComplaint().trim());
        }
        if (c.getSymptoms() != null && !c.getSymptoms().trim().isBlank()) {
            parts.add("Observed Symptoms: " + c.getSymptoms().trim());
        }
        if (c.getTreatmentPlan() != null && !c.getTreatmentPlan().trim().isBlank()) {
            parts.add("Care & Treatment Plan: " + c.getTreatmentPlan().trim());
        }
        if (parts.isEmpty()) {
            if (c.getDiagnosis() != null && !c.getDiagnosis().trim().isBlank()) {
                return "Clinical evaluation recorded for " + c.getDiagnosis().trim() + ".";
            }
            return "Consultation summary recorded by attending physician.";
        }
        return String.join(" • ", parts);
    }

    public UUID getId() {
        return id;
    }

    public void setId(UUID id) {
        this.id = id;
    }

    public String getRecordCode() {
        return recordCode;
    }

    public void setRecordCode(String recordCode) {
        this.recordCode = recordCode;
    }

    public UUID getAppointmentId() {
        return appointmentId;
    }

    public void setAppointmentId(UUID appointmentId) {
        this.appointmentId = appointmentId;
    }

    public String getAppointmentNumber() {
        return appointmentNumber;
    }

    public void setAppointmentNumber(String appointmentNumber) {
        this.appointmentNumber = appointmentNumber;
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

    public String getDoctorSpecialization() {
        return doctorSpecialization;
    }

    public void setDoctorSpecialization(String doctorSpecialization) {
        this.doctorSpecialization = doctorSpecialization;
    }

    public OffsetDateTime getConsultationDate() {
        return consultationDate;
    }

    public void setConsultationDate(OffsetDateTime consultationDate) {
        this.consultationDate = consultationDate;
    }

    public String getStatus() {
        return status;
    }

    public void setStatus(String status) {
        this.status = status;
    }

    public String getDiagnosis() {
        return diagnosis;
    }

    public void setDiagnosis(String diagnosis) {
        this.diagnosis = diagnosis;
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

    public String getTreatmentPlan() {
        return treatmentPlan;
    }

    public void setTreatmentPlan(String treatmentPlan) {
        this.treatmentPlan = treatmentPlan;
    }

    public String getConsultationSummary() {
        return consultationSummary;
    }

    public void setConsultationSummary(String consultationSummary) {
        this.consultationSummary = consultationSummary;
    }

    public String getFollowUpInstructions() {
        return followUpInstructions;
    }

    public void setFollowUpInstructions(String followUpInstructions) {
        this.followUpInstructions = followUpInstructions;
    }

    public OffsetDateTime getCreatedAt() {
        return createdAt;
    }

    public void setCreatedAt(OffsetDateTime createdAt) {
        this.createdAt = createdAt;
    }
}

