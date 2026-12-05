package com.medisphere.dto;

import com.medisphere.entity.Patient;
import com.medisphere.entity.Prescription;
import com.medisphere.entity.User;

import java.time.OffsetDateTime;
import java.util.UUID;

/**
 * DTO representing a medication prescription record.
 */
public class PrescriptionResponseDto {

    private UUID id;
    private UUID consultationId;
    private UUID patientId;
    private String patientCode;
    private String patientName;
    private UUID doctorId;
    private String doctorName;
    private String medicationName;
    private String dosage;
    private String frequency;
    private String duration;
    private String instructions;
    private String status;
    private OffsetDateTime prescribedAt;

    public PrescriptionResponseDto() {
    }

    public static PrescriptionResponseDto fromEntity(Prescription p) {
        PrescriptionResponseDto dto = new PrescriptionResponseDto();
        dto.setId(p.getId());
        if (p.getConsultation() != null) {
            dto.setConsultationId(p.getConsultation().getId());
        }
        if (p.getPatient() != null) {
            Patient pt = p.getPatient();
            dto.setPatientId(pt.getId());
            dto.setPatientCode(pt.getPatientCode());
            String fullName = pt.getEffectiveFullName();
            dto.setPatientName("Unknown Patient".equals(fullName) ? "Patient " + pt.getPatientCode() : fullName);
        }
        if (p.getDoctor() != null) {
            dto.setDoctorId(p.getDoctor().getId());
            if (p.getDoctor().getUser() != null) {
                User u = p.getDoctor().getUser();
                dto.setDoctorName("Dr. " + (u.getFirstName() + " " + (u.getLastName() != null ? u.getLastName() : "")).trim());
            }
        }
        dto.setMedicationName(p.getMedicationName());
        dto.setDosage(p.getDosage());
        dto.setFrequency(p.getFrequency());
        dto.setDuration(p.getDuration());
        dto.setInstructions(p.getInstructions());
        dto.setStatus(p.getStatus());
        dto.setPrescribedAt(p.getPrescribedAt());
        return dto;
    }

    public UUID getId() {
        return id;
    }

    public void setId(UUID id) {
        this.id = id;
    }

    public UUID getConsultationId() {
        return consultationId;
    }

    public void setConsultationId(UUID consultationId) {
        this.consultationId = consultationId;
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

    public String getMedicationName() {
        return medicationName;
    }

    public void setMedicationName(String medicationName) {
        this.medicationName = medicationName;
    }

    public String getDosage() {
        return dosage;
    }

    public void setDosage(String dosage) {
        this.dosage = dosage;
    }

    public String getFrequency() {
        return frequency;
    }

    public void setFrequency(String frequency) {
        this.frequency = frequency;
    }

    public String getDuration() {
        return duration;
    }

    public void setDuration(String duration) {
        this.duration = duration;
    }

    public String getInstructions() {
        return instructions;
    }

    public void setInstructions(String instructions) {
        this.instructions = instructions;
    }

    public String getStatus() {
        return status;
    }

    public void setStatus(String status) {
        this.status = status;
    }

    public OffsetDateTime getPrescribedAt() {
        return prescribedAt;
    }

    public void setPrescribedAt(OffsetDateTime prescribedAt) {
        this.prescribedAt = prescribedAt;
    }
}

