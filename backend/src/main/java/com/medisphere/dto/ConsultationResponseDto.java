package com.medisphere.dto;

import com.medisphere.entity.Consultation;
import com.medisphere.entity.Patient;
import com.medisphere.entity.User;

import java.time.OffsetDateTime;
import java.util.UUID;

/**
 * DTO representing persisted doctor consultation notes.
 */
public class ConsultationResponseDto {

    private UUID id;
    private UUID appointmentId;
    private String appointmentNumber;
    private UUID patientId;
    private String patientCode;
    private String patientName;
    private UUID doctorId;
    private String doctorName;
    private String chiefComplaint;
    private String symptoms;
    private String diagnosis;
    private String clinicalNotes;
    private String treatmentPlan;
    private String followUpInstructions;
    private String status;
    private OffsetDateTime consultationDate;
    private OffsetDateTime createdAt;

    public ConsultationResponseDto() {
    }

    public static ConsultationResponseDto fromEntity(Consultation c) {
        ConsultationResponseDto dto = new ConsultationResponseDto();
        dto.setId(c.getId());
        if (c.getAppointment() != null) {
            dto.setAppointmentId(c.getAppointment().getId());
            dto.setAppointmentNumber(c.getAppointment().getAppointmentNumber());
        }
        if (c.getPatient() != null) {
            Patient p = c.getPatient();
            dto.setPatientId(p.getId());
            dto.setPatientCode(p.getPatientCode());
            String fullName = p.getEffectiveFullName();
            dto.setPatientName("Unknown Patient".equals(fullName) ? "Patient " + p.getPatientCode() : fullName);
        }
        if (c.getDoctor() != null) {
            dto.setDoctorId(c.getDoctor().getId());
            if (c.getDoctor().getUser() != null) {
                User u = c.getDoctor().getUser();
                dto.setDoctorName("Dr. " + (u.getFirstName() + " " + (u.getLastName() != null ? u.getLastName() : "")).trim());
            }
        }
        dto.setChiefComplaint(c.getChiefComplaint());
        dto.setSymptoms(c.getSymptoms());
        dto.setDiagnosis(c.getDiagnosis());
        dto.setClinicalNotes(c.getClinicalNotes());
        dto.setTreatmentPlan(c.getTreatmentPlan());
        dto.setFollowUpInstructions(c.getFollowUpInstructions());
        dto.setStatus(c.getStatus());
        dto.setConsultationDate(c.getConsultationDate());
        dto.setCreatedAt(c.getCreatedAt());
        return dto;
    }

    public UUID getId() {
        return id;
    }

    public void setId(UUID id) {
        this.id = id;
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

    public OffsetDateTime getConsultationDate() {
        return consultationDate;
    }

    public void setConsultationDate(OffsetDateTime consultationDate) {
        this.consultationDate = consultationDate;
    }

    public OffsetDateTime getCreatedAt() {
        return createdAt;
    }

    public void setCreatedAt(OffsetDateTime createdAt) {
        this.createdAt = createdAt;
    }
}

