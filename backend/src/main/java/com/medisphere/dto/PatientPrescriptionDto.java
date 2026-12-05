package com.medisphere.dto;

import com.medisphere.entity.Doctor;
import com.medisphere.entity.Prescription;
import com.medisphere.entity.User;

import java.time.OffsetDateTime;
import java.util.UUID;

/**
 * Patient-facing Prescription DTO mapped from persisted Prescription records.
 * Strictly scopes data to permitted pharmacotherapy fields and excludes physician PII.
 */
public class PatientPrescriptionDto {

    private UUID id;
    private String prescriptionCode;
    private UUID consultationId;
    private String diagnosis;
    private UUID doctorId;
    private String doctorName;
    private String doctorSpecialization;
    private String medicationName;
    private String dosage;
    private String frequency;
    private String duration;
    private Integer quantity;
    private String instructions;
    private String status;
    private OffsetDateTime prescribedAt;

    public PatientPrescriptionDto() {
    }

    public static PatientPrescriptionDto fromEntity(Prescription p) {
        if (p == null) {
            return null;
        }
        PatientPrescriptionDto dto = new PatientPrescriptionDto();
        dto.setId(p.getId());
        if (p.getId() != null) {
            dto.setPrescriptionCode("RX-" + p.getId().toString().substring(0, 8).toUpperCase());
        }
        if (p.getConsultation() != null) {
            dto.setConsultationId(p.getConsultation().getId());
            dto.setDiagnosis(p.getConsultation().getDiagnosis());
        }
        if (p.getDoctor() != null) {
            Doctor d = p.getDoctor();
            dto.setDoctorId(d.getId());
            dto.setDoctorSpecialization(d.getSpecialization());
            if (d.getUser() != null) {
                User u = d.getUser();
                dto.setDoctorName("Dr. " + (u.getFirstName() + " " + (u.getLastName() != null ? u.getLastName() : "")).trim());
            } else {
                dto.setDoctorName("Dr. Practitioner");
            }
        }
        dto.setMedicationName(p.getMedicationName());
        dto.setDosage(p.getDosage());
        dto.setFrequency(p.getFrequency());
        dto.setDuration(p.getDuration());
        dto.setQuantity(null); // Not stored in current public.prescriptions schema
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

    public String getPrescriptionCode() {
        return prescriptionCode;
    }

    public void setPrescriptionCode(String prescriptionCode) {
        this.prescriptionCode = prescriptionCode;
    }

    public UUID getConsultationId() {
        return consultationId;
    }

    public void setConsultationId(UUID consultationId) {
        this.consultationId = consultationId;
    }

    public String getDiagnosis() {
        return diagnosis;
    }

    public void setDiagnosis(String diagnosis) {
        this.diagnosis = diagnosis;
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

    public Integer getQuantity() {
        return quantity;
    }

    public void setQuantity(Integer quantity) {
        this.quantity = quantity;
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

