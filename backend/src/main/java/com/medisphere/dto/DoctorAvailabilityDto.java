package com.medisphere.dto;

import java.time.LocalDate;
import java.util.List;
import java.util.UUID;

/**
 * Doctor availability and consultation slot overview DTO for Front Desk scheduling.
 */
public class DoctorAvailabilityDto {

    private UUID doctorId;
    private String doctorName;
    private String department;
    private String specialization;
    private String qualification;
    private Double consultationFee;
    private Boolean isAvailable;
    private String consultationStartTime;
    private String consultationEndTime;
    private long assignedAppointmentsCount;
    private LocalDate queryDate;
    private List<String> availableSlots;

    public DoctorAvailabilityDto() {
    }

    public DoctorAvailabilityDto(
            UUID doctorId,
            String doctorName,
            String department,
            String specialization,
            String qualification,
            Double consultationFee,
            Boolean isAvailable,
            String consultationStartTime,
            String consultationEndTime,
            long assignedAppointmentsCount,
            LocalDate queryDate,
            List<String> availableSlots) {
        this.doctorId = doctorId;
        this.doctorName = doctorName;
        this.department = department;
        this.specialization = specialization;
        this.qualification = qualification;
        this.consultationFee = consultationFee;
        this.isAvailable = isAvailable;
        this.consultationStartTime = consultationStartTime;
        this.consultationEndTime = consultationEndTime;
        this.assignedAppointmentsCount = assignedAppointmentsCount;
        this.queryDate = queryDate;
        this.availableSlots = availableSlots;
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

    public String getDepartment() {
        return department;
    }

    public void setDepartment(String department) {
        this.department = department;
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

    public void setIsAvailable(Boolean isAvailable) {
        this.isAvailable = isAvailable;
    }

    public String getConsultationStartTime() {
        return consultationStartTime;
    }

    public void setConsultationStartTime(String consultationStartTime) {
        this.consultationStartTime = consultationStartTime;
    }

    public String getConsultationEndTime() {
        return consultationEndTime;
    }

    public void setConsultationEndTime(String consultationEndTime) {
        this.consultationEndTime = consultationEndTime;
    }

    public long getAssignedAppointmentsCount() {
        return assignedAppointmentsCount;
    }

    public void setAssignedAppointmentsCount(long assignedAppointmentsCount) {
        this.assignedAppointmentsCount = assignedAppointmentsCount;
    }

    public LocalDate getQueryDate() {
        return queryDate;
    }

    public void setQueryDate(LocalDate queryDate) {
        this.queryDate = queryDate;
    }

    public List<String> getAvailableSlots() {
        return availableSlots;
    }

    public void setAvailableSlots(List<String> availableSlots) {
        this.availableSlots = availableSlots;
    }
}
