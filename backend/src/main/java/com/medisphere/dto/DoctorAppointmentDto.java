package com.medisphere.dto;

import com.medisphere.entity.Appointment;
import com.medisphere.entity.Patient;
import com.medisphere.entity.User;

import java.time.LocalDate;
import java.time.OffsetDateTime;
import java.time.Period;
import java.util.UUID;

/**
 * Doctor-specific Appointment DTO containing clinical context, patient identifiers, and schedule times.
 */
public class DoctorAppointmentDto {

    private UUID id;
    private String appointmentNumber;
    private UUID patientId;
    private String patientCode;
    private String patientName;
    private String patientGender;
    private Integer patientAge;
    private String patientPhone;
    private String patientBloodGroup;
    private String patientAllergies;
    private OffsetDateTime scheduledStartTime;
    private OffsetDateTime scheduledEndTime;
    private String status;
    private String reasonForVisit;
    private String appointmentType;

    public DoctorAppointmentDto() {
    }

    public static DoctorAppointmentDto fromEntity(Appointment a) {
        DoctorAppointmentDto dto = new DoctorAppointmentDto();
        dto.setId(a.getId());
        dto.setAppointmentNumber(a.getAppointmentNumber());
        dto.setScheduledStartTime(a.getScheduledStartTime());
        dto.setScheduledEndTime(a.getScheduledEndTime());
        dto.setStatus(a.getStatus());
        dto.setReasonForVisit(a.getReasonForVisit());
        dto.setAppointmentType("General Consultation");

        if (a.getPatient() != null) {
            Patient p = a.getPatient();
            dto.setPatientId(p.getId());
            dto.setPatientCode(p.getPatientCode());
            dto.setPatientGender(p.getGender());
            dto.setPatientBloodGroup(p.getBloodGroup());
            dto.setPatientAllergies(p.getKnownAllergies());

            if (p.getDateOfBirth() != null) {
                dto.setPatientAge(Period.between(p.getDateOfBirth(), LocalDate.now()).getYears());
            }

            String fullName = p.getEffectiveFullName();
            dto.setPatientName("Unknown Patient".equals(fullName) ? "Patient " + p.getPatientCode() : fullName);
            dto.setPatientPhone(p.getEffectivePhoneNumber());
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

    public String getPatientGender() {
        return patientGender;
    }

    public void setPatientGender(String patientGender) {
        this.patientGender = patientGender;
    }

    public Integer getPatientAge() {
        return patientAge;
    }

    public void setPatientAge(Integer patientAge) {
        this.patientAge = patientAge;
    }

    public String getPatientPhone() {
        return patientPhone;
    }

    public void setPatientPhone(String patientPhone) {
        this.patientPhone = patientPhone;
    }

    public String getPatientBloodGroup() {
        return patientBloodGroup;
    }

    public void setPatientBloodGroup(String patientBloodGroup) {
        this.patientBloodGroup = patientBloodGroup;
    }

    public String getPatientAllergies() {
        return patientAllergies;
    }

    public void setPatientAllergies(String patientAllergies) {
        this.patientAllergies = patientAllergies;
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

    public String getAppointmentType() {
        return appointmentType;
    }

    public void setAppointmentType(String appointmentType) {
        this.appointmentType = appointmentType;
    }
}

