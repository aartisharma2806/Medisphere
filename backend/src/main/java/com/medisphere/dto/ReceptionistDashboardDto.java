package com.medisphere.dto;

import java.time.OffsetDateTime;
import java.util.List;
import java.util.UUID;

/**
 * Data Transfer Object for Receptionist Dashboard overview and key operational metrics.
 */
public class ReceptionistDashboardDto {

    private long totalRegisteredPatients;
    private long todayAppointments;
    private long waitingPatients;
    private long inProgressPatients;
    private long completedAppointments;
    private long cancelledAppointments;
    private long availableDoctors;
    private long upcomingAppointments;

    private List<AppointmentSummaryDto> todayAppointmentsList;
    private List<DoctorSummaryDto> availableDoctorsList;

    public ReceptionistDashboardDto() {
    }

    public ReceptionistDashboardDto(
            long totalRegisteredPatients,
            long todayAppointments,
            long waitingPatients,
            long inProgressPatients,
            long completedAppointments,
            long cancelledAppointments,
            long availableDoctors,
            long upcomingAppointments,
            List<AppointmentSummaryDto> todayAppointmentsList,
            List<DoctorSummaryDto> availableDoctorsList) {
        this.totalRegisteredPatients = totalRegisteredPatients;
        this.todayAppointments = todayAppointments;
        this.waitingPatients = waitingPatients;
        this.inProgressPatients = inProgressPatients;
        this.completedAppointments = completedAppointments;
        this.cancelledAppointments = cancelledAppointments;
        this.availableDoctors = availableDoctors;
        this.upcomingAppointments = upcomingAppointments;
        this.todayAppointmentsList = todayAppointmentsList;
        this.availableDoctorsList = availableDoctorsList;
    }

    public long getTotalRegisteredPatients() {
        return totalRegisteredPatients;
    }

    public void setTotalRegisteredPatients(long totalRegisteredPatients) {
        this.totalRegisteredPatients = totalRegisteredPatients;
    }

    public long getTodayAppointments() {
        return todayAppointments;
    }

    public void setTodayAppointments(long todayAppointments) {
        this.todayAppointments = todayAppointments;
    }

    public long getWaitingPatients() {
        return waitingPatients;
    }

    public void setWaitingPatients(long waitingPatients) {
        this.waitingPatients = waitingPatients;
    }

    public long getInProgressPatients() {
        return inProgressPatients;
    }

    public void setInProgressPatients(long inProgressPatients) {
        this.inProgressPatients = inProgressPatients;
    }

    public long getCompletedAppointments() {
        return completedAppointments;
    }

    public void setCompletedAppointments(long completedAppointments) {
        this.completedAppointments = completedAppointments;
    }

    public long getCancelledAppointments() {
        return cancelledAppointments;
    }

    public void setCancelledAppointments(long cancelledAppointments) {
        this.cancelledAppointments = cancelledAppointments;
    }

    public long getAvailableDoctors() {
        return availableDoctors;
    }

    public void setAvailableDoctors(long availableDoctors) {
        this.availableDoctors = availableDoctors;
    }

    public long getUpcomingAppointments() {
        return upcomingAppointments;
    }

    public void setUpcomingAppointments(long upcomingAppointments) {
        this.upcomingAppointments = upcomingAppointments;
    }

    public List<AppointmentSummaryDto> getTodayAppointmentsList() {
        return todayAppointmentsList;
    }

    public void setTodayAppointmentsList(List<AppointmentSummaryDto> todayAppointmentsList) {
        this.todayAppointmentsList = todayAppointmentsList;
    }

    public List<DoctorSummaryDto> getAvailableDoctorsList() {
        return availableDoctorsList;
    }

    public void setAvailableDoctorsList(List<DoctorSummaryDto> availableDoctorsList) {
        this.availableDoctorsList = availableDoctorsList;
    }

    public static class AppointmentSummaryDto {
        private UUID id;
        private String appointmentNumber;
        private String patientName;
        private String patientCode;
        private String doctorName;
        private String doctorSpecialization;
        private OffsetDateTime scheduledStartTime;
        private OffsetDateTime scheduledEndTime;
        private String status;
        private String reasonForVisit;

        public AppointmentSummaryDto() {}

        public AppointmentSummaryDto(
                UUID id,
                String appointmentNumber,
                String patientName,
                String patientCode,
                String doctorName,
                String doctorSpecialization,
                OffsetDateTime scheduledStartTime,
                OffsetDateTime scheduledEndTime,
                String status,
                String reasonForVisit) {
            this.id = id;
            this.appointmentNumber = appointmentNumber;
            this.patientName = patientName;
            this.patientCode = patientCode;
            this.doctorName = doctorName;
            this.doctorSpecialization = doctorSpecialization;
            this.scheduledStartTime = scheduledStartTime;
            this.scheduledEndTime = scheduledEndTime;
            this.status = status;
            this.reasonForVisit = reasonForVisit;
        }

        public UUID getId() { return id; }
        public void setId(UUID id) { this.id = id; }
        public String getAppointmentNumber() { return appointmentNumber; }
        public void setAppointmentNumber(String appointmentNumber) { this.appointmentNumber = appointmentNumber; }
        public String getPatientName() { return patientName; }
        public void setPatientName(String patientName) { this.patientName = patientName; }
        public String getPatientCode() { return patientCode; }
        public void setPatientCode(String patientCode) { this.patientCode = patientCode; }
        public String getDoctorName() { return doctorName; }
        public void setDoctorName(String doctorName) { this.doctorName = doctorName; }
        public String getDoctorSpecialization() { return doctorSpecialization; }
        public void setDoctorSpecialization(String doctorSpecialization) { this.doctorSpecialization = doctorSpecialization; }
        public OffsetDateTime getScheduledStartTime() { return scheduledStartTime; }
        public void setScheduledStartTime(OffsetDateTime scheduledStartTime) { this.scheduledStartTime = scheduledStartTime; }
        public OffsetDateTime getScheduledEndTime() { return scheduledEndTime; }
        public void setScheduledEndTime(OffsetDateTime scheduledEndTime) { this.scheduledEndTime = scheduledEndTime; }
        public String getStatus() { return status; }
        public void setStatus(String status) { this.status = status; }
        public String getReasonForVisit() { return reasonForVisit; }
        public void setReasonForVisit(String reasonForVisit) { this.reasonForVisit = reasonForVisit; }
    }

    public static class DoctorSummaryDto {
        private UUID id;
        private String doctorName;
        private String specialization;
        private String qualification;
        private Boolean isAvailable;
        private Double consultationFee;

        public DoctorSummaryDto() {}

        public DoctorSummaryDto(
                UUID id,
                String doctorName,
                String specialization,
                String qualification,
                Boolean isAvailable,
                Double consultationFee) {
            this.id = id;
            this.doctorName = doctorName;
            this.specialization = specialization;
            this.qualification = qualification;
            this.isAvailable = isAvailable;
            this.consultationFee = consultationFee;
        }

        public UUID getId() { return id; }
        public void setId(UUID id) { this.id = id; }
        public String getDoctorName() { return doctorName; }
        public void setDoctorName(String doctorName) { this.doctorName = doctorName; }
        public String getSpecialization() { return specialization; }
        public void setSpecialization(String specialization) { this.specialization = specialization; }
        public String getQualification() { return qualification; }
        public void setQualification(String qualification) { this.qualification = qualification; }
        public Boolean getIsAvailable() { return isAvailable; }
        public void setIsAvailable(Boolean isAvailable) { this.isAvailable = isAvailable; }
        public Double getConsultationFee() { return consultationFee; }
        public void setConsultationFee(Double consultationFee) { this.consultationFee = consultationFee; }
    }
}
