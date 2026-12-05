package com.medisphere.dto;

import com.medisphere.entity.Doctor;
import com.medisphere.entity.User;

import java.util.UUID;

/**
 * Doctor directory DTO for patient discovery.
 * Strictly excludes private staff records (salary, home address, personal phone/email, license/staff credentials).
 */
public class PatientDoctorDto {

    public static final String STANDARD_WORKING_HOURS = "09:00 AM - 05:00 PM";

    private UUID id;
    private String fullName;
    private String specialization;
    private String qualification;
    private Double consultationFee;
    private Boolean isAvailable;
    private String biography;
    private String avatarUrl;
    private String workingHours = STANDARD_WORKING_HOURS;

    public PatientDoctorDto() {
    }

    public PatientDoctorDto(
            UUID id,
            String fullName,
            String specialization,
            String qualification,
            Double consultationFee,
            Boolean isAvailable,
            String biography) {
        this(id, fullName, specialization, qualification, consultationFee, isAvailable, biography, null, STANDARD_WORKING_HOURS);
    }

    public PatientDoctorDto(
            UUID id,
            String fullName,
            String specialization,
            String qualification,
            Double consultationFee,
            Boolean isAvailable,
            String biography,
            String avatarUrl,
            String workingHours) {
        this.id = id;
        this.fullName = fullName;
        this.specialization = specialization;
        this.qualification = qualification;
        this.consultationFee = consultationFee;
        this.isAvailable = isAvailable;
        this.biography = biography;
        this.avatarUrl = avatarUrl;
        this.workingHours = workingHours != null ? workingHours : STANDARD_WORKING_HOURS;
    }

    public static PatientDoctorDto fromEntity(Doctor doctor) {
        if (doctor == null) return null;
        String name = "Dr. Practitioner";
        String avatar = null;
        if (doctor.getUser() != null) {
            User u = doctor.getUser();
            name = "Dr. " + (u.getFirstName() + " " + (u.getLastName() != null ? u.getLastName() : "")).trim();
            if (u.getAvatarUrl() != null && !u.getAvatarUrl().isBlank()) {
                avatar = u.getAvatarUrl().trim();
            }
        }

        Double fee = doctor.getConsultationFee() != null ? doctor.getConsultationFee().doubleValue() : null;

        return new PatientDoctorDto(
                doctor.getId(),
                name,
                doctor.getSpecialization(),
                doctor.getQualification(),
                fee,
                doctor.getIsAvailable(),
                doctor.getBiography(),
                avatar,
                STANDARD_WORKING_HOURS
        );
    }

    public UUID getId() {
        return id;
    }

    public void setId(UUID id) {
        this.id = id;
    }

    public String getFullName() {
        return fullName;
    }

    public void setFullName(String fullName) {
        this.fullName = fullName;
    }

    public String getSpecialization() {
        return specialization;
    }

    public void setSpecialization(String specialization) {
        this.specialization = specialization;
    }

    public String getQualification() {
        return qualification;
    }

    public void setQualification(String qualification) {
        this.qualification = qualification;
    }

    public Double getConsultationFee() {
        return consultationFee;
    }

    public void setConsultationFee(Double consultationFee) {
        this.consultationFee = consultationFee;
    }

    public Boolean getIsAvailable() {
        return isAvailable;
    }

    public void setIsAvailable(Boolean available) {
        isAvailable = available;
    }

    public String getBiography() {
        return biography;
    }

    public void setBiography(String biography) {
        this.biography = biography;
    }

    public String getAvatarUrl() {
        return avatarUrl;
    }

    public void setAvatarUrl(String avatarUrl) {
        this.avatarUrl = avatarUrl;
    }

    public String getWorkingHours() {
        return workingHours;
    }

    public void setWorkingHours(String workingHours) {
        this.workingHours = workingHours;
    }
}

