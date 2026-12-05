package com.medisphere.dto;

import java.time.OffsetDateTime;
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;

/**
 * Approved public doctor profile details plus the authenticated patient's own
 * visit relationship with this doctor. Never exposes private staff PII or
 * any other patient's clinical information.
 */
public class PatientDoctorDetailsDto {

    private UUID id;
    private String fullName;
    private String avatarUrl;
    private String specialization;
    private String qualification;
    private Double consultationFee;
    private Boolean isAvailable;
    private String biography;
    private String workingHours;
    private String lunchBreak;
    private int slotDurationMinutes;
    private List<String> todayAvailableSlots = new ArrayList<>();

    // Strictly scoped to the currently authenticated patient only
    private long totalPatientVisitsWithDoctor;
    private OffsetDateTime lastVisitDate;
    private List<PatientDoctorVisitDto> patientAppointmentsWithDoctor = new ArrayList<>();

    public PatientDoctorDetailsDto() {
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

    public String getAvatarUrl() {
        return avatarUrl;
    }

    public void setAvatarUrl(String avatarUrl) {
        this.avatarUrl = avatarUrl;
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

    public String getWorkingHours() {
        return workingHours;
    }

    public void setWorkingHours(String workingHours) {
        this.workingHours = workingHours;
    }

    public String getLunchBreak() {
        return lunchBreak;
    }

    public void setLunchBreak(String lunchBreak) {
        this.lunchBreak = lunchBreak;
    }

    public int getSlotDurationMinutes() {
        return slotDurationMinutes;
    }

    public void setSlotDurationMinutes(int slotDurationMinutes) {
        this.slotDurationMinutes = slotDurationMinutes;
    }

    public List<String> getTodayAvailableSlots() {
        return todayAvailableSlots;
    }

    public void setTodayAvailableSlots(List<String> todayAvailableSlots) {
        this.todayAvailableSlots = todayAvailableSlots != null ? todayAvailableSlots : new ArrayList<>();
    }

    public long getTotalPatientVisitsWithDoctor() {
        return totalPatientVisitsWithDoctor;
    }

    public void setTotalPatientVisitsWithDoctor(long totalPatientVisitsWithDoctor) {
        this.totalPatientVisitsWithDoctor = totalPatientVisitsWithDoctor;
    }

    public OffsetDateTime getLastVisitDate() {
        return lastVisitDate;
    }

    public void setLastVisitDate(OffsetDateTime lastVisitDate) {
        this.lastVisitDate = lastVisitDate;
    }

    public List<PatientDoctorVisitDto> getPatientAppointmentsWithDoctor() {
        return patientAppointmentsWithDoctor;
    }

    public void setPatientAppointmentsWithDoctor(List<PatientDoctorVisitDto> patientAppointmentsWithDoctor) {
        this.patientAppointmentsWithDoctor = patientAppointmentsWithDoctor != null
                ? patientAppointmentsWithDoctor
                : new ArrayList<>();
    }

    /**
     * Summary of the authenticated patient's own past/upcoming visit with this physician.
     */
    public static class PatientDoctorVisitDto {
        private UUID appointmentId;
        private String appointmentNumber;
        private OffsetDateTime scheduledStartTime;
        private OffsetDateTime scheduledEndTime;
        private String status;
        private String reasonForVisit;
        private boolean hasConsultationRecord;

        public PatientDoctorVisitDto() {
        }

        public PatientDoctorVisitDto(
                UUID appointmentId,
                String appointmentNumber,
                OffsetDateTime scheduledStartTime,
                OffsetDateTime scheduledEndTime,
                String status,
                String reasonForVisit,
                boolean hasConsultationRecord) {
            this.appointmentId = appointmentId;
            this.appointmentNumber = appointmentNumber;
            this.scheduledStartTime = scheduledStartTime;
            this.scheduledEndTime = scheduledEndTime;
            this.status = status;
            this.reasonForVisit = reasonForVisit;
            this.hasConsultationRecord = hasConsultationRecord;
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

        public boolean isHasConsultationRecord() {
            return hasConsultationRecord;
        }

        public void setHasConsultationRecord(boolean hasConsultationRecord) {
            this.hasConsultationRecord = hasConsultationRecord;
        }
    }
}

