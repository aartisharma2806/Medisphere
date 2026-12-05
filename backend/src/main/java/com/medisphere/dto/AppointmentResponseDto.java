package com.medisphere.dto;

import com.medisphere.entity.Appointment;
import com.medisphere.entity.Doctor;
import com.medisphere.entity.Patient;
import com.medisphere.entity.User;

import java.time.OffsetDateTime;
import java.util.UUID;

/**
 * Standard Appointment Response DTO for Receptionist scheduling and queue dispatch.
 */
public class AppointmentResponseDto {

    private UUID id;
    private String appointmentNumber;

    // Patient info
    private UUID patientId;
    private String patientCode;
    private String patientName;
    private String patientPhone;

    // Doctor info
    private UUID doctorId;
    private String doctorName;
    private String doctorDepartment;
    private String doctorSpecialization;

    // Schedule & Status
    private OffsetDateTime scheduledStartTime;
    private OffsetDateTime scheduledEndTime;
    private String status;
    private String reasonForVisit;
    private OffsetDateTime createdAt;

    public AppointmentResponseDto() {
    }

    public static AppointmentResponseDto fromEntity(Appointment a) {
        AppointmentResponseDto dto = new AppointmentResponseDto();
        dto.setId(a.getId());
        dto.setAppointmentNumber(a.getAppointmentNumber());
        dto.setScheduledStartTime(a.getScheduledStartTime());
        dto.setScheduledEndTime(a.getScheduledEndTime());
        dto.setStatus(a.getStatus());
        dto.setReasonForVisit(a.getReasonForVisit());
        dto.setCreatedAt(a.getCreatedAt());

        if (a.getPatient() != null) {
            Patient p = a.getPatient();
            dto.setPatientId(p.getId());
            dto.setPatientCode(p.getPatientCode());
            dto.setPatientName(p.getEffectiveFullName());
            dto.setPatientPhone(p.getEffectivePhoneNumber());
        }

        if (a.getDoctor() != null) {
            Doctor d = a.getDoctor();
            dto.setDoctorId(d.getId());
            dto.setDoctorSpecialization(d.getSpecialization());
            dto.setDoctorDepartment(d.getSpecialization()); // Fallback to specialization if department not separate
            if (d.getUser() != null) {
                User u = d.getUser();
                dto.setDoctorName("Dr. " + (u.getFirstName() + " " + (u.getLastName() != null ? u.getLastName() : "")).trim());
            } else {
                dto.setDoctorName("Dr. Practitioner");
            }
        }

        return dto;
    }

    public UUID getId() {
        return id;
    }

    public void setId(UUID id) {
        this.id = id;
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

    public String getDoctorDepartment() {
        return doctorDepartment;
    }

    public void setDoctorDepartment(String doctorDepartment) {
        this.doctorDepartment = doctorDepartment;
    }

    public String getDoctorSpecialization() {
        return doctorSpecialization;
    }

    public void setDoctorSpecialization(String doctorSpecialization) {
        this.doctorSpecialization = doctorSpecialization;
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

    public OffsetDateTime getCreatedAt() {
        return createdAt;
    }

    public void setCreatedAt(OffsetDateTime createdAt) {
        this.createdAt = createdAt;
    }
}
