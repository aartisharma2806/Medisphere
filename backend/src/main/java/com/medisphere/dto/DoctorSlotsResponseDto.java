package com.medisphere.dto;

import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;

/**
 * Doctor availability and open consultation slots DTO for patient appointment scheduling.
 */
public class DoctorSlotsResponseDto {

    private UUID doctorId;
    private String doctorName;
    private String specialization;
    private LocalDate date;
    private Boolean isDoctorAvailable;
    private List<String> availableSlots = new ArrayList<>();

    public DoctorSlotsResponseDto() {
    }

    public DoctorSlotsResponseDto(
            UUID doctorId,
            String doctorName,
            String specialization,
            LocalDate date,
            Boolean isDoctorAvailable,
            List<String> availableSlots) {
        this.doctorId = doctorId;
        this.doctorName = doctorName;
        this.specialization = specialization;
        this.date = date;
        this.isDoctorAvailable = isDoctorAvailable;
        this.availableSlots = availableSlots != null ? availableSlots : new ArrayList<>();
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

    public String getSpecialization() {
        return specialization;
    }

    public void setSpecialization(String specialization) {
        this.specialization = specialization;
    }

    public LocalDate getDate() {
        return date;
    }

    public void setDate(LocalDate date) {
        this.date = date;
    }

    public Boolean getIsDoctorAvailable() {
        return isDoctorAvailable;
    }

    public void setIsDoctorAvailable(Boolean doctorAvailable) {
        isDoctorAvailable = doctorAvailable;
    }

    public List<String> getAvailableSlots() {
        return availableSlots;
    }

    public void setAvailableSlots(List<String> availableSlots) {
        this.availableSlots = availableSlots;
    }
}

