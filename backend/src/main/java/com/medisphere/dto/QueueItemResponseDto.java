package com.medisphere.dto;

import java.time.OffsetDateTime;
import java.util.UUID;

/**
 * Data Transfer Object representing an active entry in the OPD patient queue.
 */
public class QueueItemResponseDto {

    private int queueNumber;
    private UUID appointmentId;
    private String appointmentNumber;

    // Patient Info
    private UUID patientId;
    private String patientCode;
    private String patientName;
    private String patientPhone;

    // Doctor Info
    private UUID doctorId;
    private String doctorName;
    private String doctorSpecialization;

    // Schedule & Queue Status
    private OffsetDateTime appointmentTime;
    private long waitingDurationMinutes;
    private String queueStatus;
    private String reasonForVisit;

    public QueueItemResponseDto() {
    }

    public QueueItemResponseDto(
            int queueNumber,
            UUID appointmentId,
            String appointmentNumber,
            UUID patientId,
            String patientCode,
            String patientName,
            String patientPhone,
            UUID doctorId,
            String doctorName,
            String doctorSpecialization,
            OffsetDateTime appointmentTime,
            long waitingDurationMinutes,
            String queueStatus,
            String reasonForVisit) {
        this.queueNumber = queueNumber;
        this.appointmentId = appointmentId;
        this.appointmentNumber = appointmentNumber;
        this.patientId = patientId;
        this.patientCode = patientCode;
        this.patientName = patientName;
        this.patientPhone = patientPhone;
        this.doctorId = doctorId;
        this.doctorName = doctorName;
        this.doctorSpecialization = doctorSpecialization;
        this.appointmentTime = appointmentTime;
        this.waitingDurationMinutes = waitingDurationMinutes;
        this.queueStatus = queueStatus;
        this.reasonForVisit = reasonForVisit;
    }

    public int getQueueNumber() {
        return queueNumber;
    }

    public void setQueueNumber(int queueNumber) {
        this.queueNumber = queueNumber;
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

    public String getPatientPhone() {
        return patientPhone;
    }

    public void setPatientPhone(String patientPhone) {
        this.patientPhone = patientPhone;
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

    public OffsetDateTime getAppointmentTime() {
        return appointmentTime;
    }

    public void setAppointmentTime(OffsetDateTime appointmentTime) {
        this.appointmentTime = appointmentTime;
    }

    public long getWaitingDurationMinutes() {
        return waitingDurationMinutes;
    }

    public void setWaitingDurationMinutes(long waitingDurationMinutes) {
        this.waitingDurationMinutes = waitingDurationMinutes;
    }

    public String getQueueStatus() {
        return queueStatus;
    }

    public void setQueueStatus(String queueStatus) {
        this.queueStatus = queueStatus;
    }

    public String getReasonForVisit() {
        return reasonForVisit;
    }

    public void setReasonForVisit(String reasonForVisit) {
        this.reasonForVisit = reasonForVisit;
    }
}
