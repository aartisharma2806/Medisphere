package com.medisphere.dto;

import java.time.OffsetDateTime;
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;

/**
 * Real database-derived KPI metrics, identity information, and activity feed for the Patient Portal overview.
 */
public class PatientDashboardDto {

    private UUID patientId;
    private String patientCode;
    private String fullName;
    private String email;
    private Boolean isProfileComplete;

    // Database-derived KPI counts
    private long upcomingAppointmentsCount;
    private long completedAppointmentsCount;
    private long activePrescriptionsCount;
    private long availableLabReportsCount;

    // Next scheduled appointment
    private NextAppointmentDto nextUpcomingAppointment;

    // Recent activity feed (appointments, prescriptions, lab results)
    private List<RecentActivityDto> recentActivities = new ArrayList<>();

    public PatientDashboardDto() {
    }

    public PatientDashboardDto(
            UUID patientId,
            String patientCode,
            String fullName,
            String email,
            Boolean isProfileComplete,
            long upcomingAppointmentsCount,
            long completedAppointmentsCount,
            long activePrescriptionsCount,
            long availableLabReportsCount,
            NextAppointmentDto nextUpcomingAppointment,
            List<RecentActivityDto> recentActivities) {
        this.patientId = patientId;
        this.patientCode = patientCode;
        this.fullName = fullName;
        this.email = email;
        this.isProfileComplete = isProfileComplete;
        this.upcomingAppointmentsCount = upcomingAppointmentsCount;
        this.completedAppointmentsCount = completedAppointmentsCount;
        this.activePrescriptionsCount = activePrescriptionsCount;
        this.availableLabReportsCount = availableLabReportsCount;
        this.nextUpcomingAppointment = nextUpcomingAppointment;
        this.recentActivities = recentActivities != null ? recentActivities : new ArrayList<>();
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

    public String getFullName() {
        return fullName;
    }

    public void setFullName(String fullName) {
        this.fullName = fullName;
    }

    public String getEmail() {
        return email;
    }

    public void setEmail(String email) {
        this.email = email;
    }

    public Boolean getIsProfileComplete() {
        return isProfileComplete;
    }

    public void setIsProfileComplete(Boolean profileComplete) {
        isProfileComplete = profileComplete;
    }

    public long getUpcomingAppointmentsCount() {
        return upcomingAppointmentsCount;
    }

    public void setUpcomingAppointmentsCount(long upcomingAppointmentsCount) {
        this.upcomingAppointmentsCount = upcomingAppointmentsCount;
    }

    public long getCompletedAppointmentsCount() {
        return completedAppointmentsCount;
    }

    public void setCompletedAppointmentsCount(long completedAppointmentsCount) {
        this.completedAppointmentsCount = completedAppointmentsCount;
    }

    public long getActivePrescriptionsCount() {
        return activePrescriptionsCount;
    }

    public void setActivePrescriptionsCount(long activePrescriptionsCount) {
        this.activePrescriptionsCount = activePrescriptionsCount;
    }

    public long getAvailableLabReportsCount() {
        return availableLabReportsCount;
    }

    public void setAvailableLabReportsCount(long availableLabReportsCount) {
        this.availableLabReportsCount = availableLabReportsCount;
    }

    public NextAppointmentDto getNextUpcomingAppointment() {
        return nextUpcomingAppointment;
    }

    public void setNextUpcomingAppointment(NextAppointmentDto nextUpcomingAppointment) {
        this.nextUpcomingAppointment = nextUpcomingAppointment;
    }

    public List<RecentActivityDto> getRecentActivities() {
        return recentActivities;
    }

    public void setRecentActivities(List<RecentActivityDto> recentActivities) {
        this.recentActivities = recentActivities;
    }

    /**
     * Next upcoming consultation summary.
     */
    public static class NextAppointmentDto {
        private UUID appointmentId;
        private String appointmentNumber;
        private UUID doctorId;
        private String doctorName;
        private String specialization;
        private OffsetDateTime scheduledStartTime;
        private OffsetDateTime scheduledEndTime;
        private String status;
        private String reasonForVisit;

        public NextAppointmentDto() {
        }

        public NextAppointmentDto(
                UUID appointmentId,
                String appointmentNumber,
                UUID doctorId,
                String doctorName,
                String specialization,
                OffsetDateTime scheduledStartTime,
                OffsetDateTime scheduledEndTime,
                String status,
                String reasonForVisit) {
            this.appointmentId = appointmentId;
            this.appointmentNumber = appointmentNumber;
            this.doctorId = doctorId;
            this.doctorName = doctorName;
            this.specialization = specialization;
            this.scheduledStartTime = scheduledStartTime;
            this.scheduledEndTime = scheduledEndTime;
            this.status = status;
            this.reasonForVisit = reasonForVisit;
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

        public String getSpecialization() {
            return specialization;
        }

        public void setSpecialization(String specialization) {
            this.specialization = specialization;
        }

        public OffsetDateTime getScheduledStartTime() {
            return scheduledStartTime;
        }

        public void setScheduledStartTime(OffsetDateTime scheduledStartTime) {
            this.scheduledStartTime = scheduledStartTime;
        }

        public OffsetDateTime getScheduledEndTime() {
            return scheduledEndTime;
        }

        public void setScheduledEndTime(OffsetDateTime scheduledEndTime) {
            this.scheduledEndTime = scheduledEndTime;
        }

        public String getStatus() {
            return status;
        }

        public void setStatus(String status) {
            this.status = status;
        }

        public String getReasonForVisit() {
            return reasonForVisit;
        }

        public void setReasonForVisit(String reasonForVisit) {
            this.reasonForVisit = reasonForVisit;
        }
    }

    /**
     * Unified timeline activity event item.
     */
    public static class RecentActivityDto {
        private String id;
        private String type; // "APPOINTMENT", "PRESCRIPTION", "LAB_REPORT"
        private String title;
        private String description;
        private OffsetDateTime timestamp;
        private String status;

        public RecentActivityDto() {
        }

        public RecentActivityDto(String id, String type, String title, String description, OffsetDateTime timestamp, String status) {
            this.id = id;
            this.type = type;
            this.title = title;
            this.description = description;
            this.timestamp = timestamp;
            this.status = status;
        }

        public String getId() {
            return id;
        }

        public void setId(String id) {
            this.id = id;
        }

        public String getType() {
            return type;
        }

        public void setType(String type) {
            this.type = type;
        }

        public String getTitle() {
            return title;
        }

        public void setTitle(String title) {
            this.title = title;
        }

        public String getDescription() {
            return description;
        }

        public void setDescription(String description) {
            this.description = description;
        }

        public OffsetDateTime getTimestamp() {
            return timestamp;
        }

        public void setTimestamp(OffsetDateTime timestamp) {
            this.timestamp = timestamp;
        }

        public String getStatus() {
            return status;
        }

        public void setStatus(String status) {
            this.status = status;
        }
    }
}

