package com.medisphere.dto;

import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Digits;
import jakarta.validation.constraints.Size;

import java.math.BigDecimal;

/**
 * DTO for updating doctor practice preferences and availability.
 */
public class UpdateDoctorProfileDto {

    @Size(max = 100, message = "Specialization must not exceed 100 characters")
    private String specialization;

    @Size(max = 150, message = "Qualification must not exceed 150 characters")
    private String qualification;

    @DecimalMin(value = "0.00", inclusive = true, message = "Consultation fee must be zero or positive")
    @Digits(integer = 8, fraction = 2, message = "Consultation fee format is invalid")
    private BigDecimal consultationFee;

    private Boolean isAvailable;

    @Size(max = 2000, message = "Biography must not exceed 2000 characters")
    private String biography;

    public UpdateDoctorProfileDto() {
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

    public BigDecimal getConsultationFee() {
        return consultationFee;
    }

    public void setConsultationFee(BigDecimal consultationFee) {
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
}

