package com.medisphere.dto;

import java.util.List;
import java.util.UUID;

/**
 * Aggregated KPI metrics, operational schedules, and clinical feeds for the Doctor Dashboard.
 */
public class DoctorDashboardDto {

    private UUID doctorId;
    private String doctorName;
    private String specialization;
    private String qualification;
    private Boolean isAvailable;

    // 4 Primary KPI Metrics
    private long todayAppointmentsCount;
    private long pendingConsultationsCount;
    private long completedConsultationsCount;
    private long totalAssignedPatientsCount;

    // Workspace columns
    private List<DoctorAppointmentDto> todaySchedule;
    private List<DoctorAppointmentDto> upcomingConsultations;

    // Additional clinical sections
    private List<ConsultationResponseDto> recentConsultations;
    private List<PrescriptionResponseDto> recentPrescriptions;
    private List<LabReportResponseDto> pendingLabReports;
    private DoctorScheduleDto todayScheduleSummary;

    public DoctorDashboardDto() {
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

    public String getQualification() {
        return qualification;
    }

    public void setQualification(String qualification) {
        this.qualification = qualification;
    }

    public Boolean getIsAvailable() {
        return isAvailable;
    }

    public void setIsAvailable(Boolean available) {
        isAvailable = available;
    }

    public long getTodayAppointmentsCount() {
        return todayAppointmentsCount;
    }

    public void setTodayAppointmentsCount(long todayAppointmentsCount) {
        this.todayAppointmentsCount = todayAppointmentsCount;
    }

    public long getPendingConsultationsCount() {
        return pendingConsultationsCount;
    }

    public void setPendingConsultationsCount(long pendingConsultationsCount) {
        this.pendingConsultationsCount = pendingConsultationsCount;
    }

    public long getCompletedConsultationsCount() {
        return completedConsultationsCount;
    }

    public void setCompletedConsultationsCount(long completedConsultationsCount) {
        this.completedConsultationsCount = completedConsultationsCount;
    }

    public long getTotalAssignedPatientsCount() {
        return totalAssignedPatientsCount;
    }

    public void setTotalAssignedPatientsCount(long totalAssignedPatientsCount) {
        this.totalAssignedPatientsCount = totalAssignedPatientsCount;
    }

    public List<DoctorAppointmentDto> getTodaySchedule() {
        return todaySchedule;
    }

    public void setTodaySchedule(List<DoctorAppointmentDto> todaySchedule) {
        this.todaySchedule = todaySchedule;
    }

    public List<DoctorAppointmentDto> getUpcomingConsultations() {
        return upcomingConsultations;
    }

    public void setUpcomingConsultations(List<DoctorAppointmentDto> upcomingConsultations) {
        this.upcomingConsultations = upcomingConsultations;
    }

    public List<ConsultationResponseDto> getRecentConsultations() {
        return recentConsultations;
    }

    public void setRecentConsultations(List<ConsultationResponseDto> recentConsultations) {
        this.recentConsultations = recentConsultations;
    }

    public List<PrescriptionResponseDto> getRecentPrescriptions() {
        return recentPrescriptions;
    }

    public void setRecentPrescriptions(List<PrescriptionResponseDto> recentPrescriptions) {
        this.recentPrescriptions = recentPrescriptions;
    }

    public List<LabReportResponseDto> getPendingLabReports() {
        return pendingLabReports;
    }

    public void setPendingLabReports(List<LabReportResponseDto> pendingLabReports) {
        this.pendingLabReports = pendingLabReports;
    }

    public DoctorScheduleDto getTodayScheduleSummary() {
        return todayScheduleSummary;
    }

    public void setTodayScheduleSummary(DoctorScheduleDto todayScheduleSummary) {
        this.todayScheduleSummary = todayScheduleSummary;
    }
}

