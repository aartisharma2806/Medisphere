package com.medisphere.dto;

import com.medisphere.entity.Patient;
import com.medisphere.entity.User;

import java.time.LocalDate;
import java.time.OffsetDateTime;
import java.time.Period;
import java.util.UUID;

/**
 * Clinical summary of a patient assigned to or treated by a doctor.
 */
public class DoctorPatientSummaryDto {

    private UUID id;
    private String patientCode;
    private String fullName;
    private String email;
    private String phoneNumber;
    private String gender;
    private Integer age;
    private LocalDate dateOfBirth;
    private String bloodGroup;
    private String knownAllergies;
    private String emergencyContactName;
    private String emergencyContactPhone;
    private long totalConsultations;
    private OffsetDateTime lastConsultationDate;

    public DoctorPatientSummaryDto() {
    }

    public static DoctorPatientSummaryDto fromEntity(Patient p, long totalConsultations, OffsetDateTime lastConsultationDate) {
        DoctorPatientSummaryDto dto = new DoctorPatientSummaryDto();
        dto.setId(p.getId());
        dto.setPatientCode(p.getPatientCode());
        dto.setGender(p.getGender());
        dto.setDateOfBirth(p.getDateOfBirth());
        dto.setBloodGroup(p.getBloodGroup());
        dto.setKnownAllergies(p.getKnownAllergies());
        dto.setEmergencyContactName(p.getEmergencyContactName());
        dto.setEmergencyContactPhone(p.getEmergencyContactPhone());
        dto.setTotalConsultations(totalConsultations);
        dto.setLastConsultationDate(lastConsultationDate);

        if (p.getDateOfBirth() != null) {
            dto.setAge(Period.between(p.getDateOfBirth(), LocalDate.now()).getYears());
        }

        String fullName = p.getEffectiveFullName();
        dto.setFullName("Unknown Patient".equals(fullName) ? "Patient " + p.getPatientCode() : fullName);
        dto.setEmail(p.getEffectiveEmail());
        dto.setPhoneNumber(p.getEffectivePhoneNumber());

        return dto;
    }

    public UUID getId() {
        return id;
    }

    public void setId(UUID id) {
        this.id = id;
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

    public String getPhoneNumber() {
        return phoneNumber;
    }

    public void setPhoneNumber(String phoneNumber) {
        this.phoneNumber = phoneNumber;
    }

    public String getGender() {
        return gender;
    }

    public void setGender(String gender) {
        this.gender = gender;
    }

    public Integer getAge() {
        return age;
    }

    public void setAge(Integer age) {
        this.age = age;
    }

    public LocalDate getDateOfBirth() {
        return dateOfBirth;
    }

    public void setDateOfBirth(LocalDate dateOfBirth) {
        this.dateOfBirth = dateOfBirth;
    }

    public String getBloodGroup() {
        return bloodGroup;
    }

    public void setBloodGroup(String bloodGroup) {
        this.bloodGroup = bloodGroup;
    }

    public String getKnownAllergies() {
        return knownAllergies;
    }

    public void setKnownAllergies(String knownAllergies) {
        this.knownAllergies = knownAllergies;
    }

    public String getEmergencyContactName() {
        return emergencyContactName;
    }

    public void setEmergencyContactName(String emergencyContactName) {
        this.emergencyContactName = emergencyContactName;
    }

    public String getEmergencyContactPhone() {
        return emergencyContactPhone;
    }

    public void setEmergencyContactPhone(String emergencyContactPhone) {
        this.emergencyContactPhone = emergencyContactPhone;
    }

    public long getTotalConsultations() {
        return totalConsultations;
    }

    public void setTotalConsultations(long totalConsultations) {
        this.totalConsultations = totalConsultations;
    }

    public OffsetDateTime getLastConsultationDate() {
        return lastConsultationDate;
    }

    public void setLastConsultationDate(OffsetDateTime lastConsultationDate) {
        this.lastConsultationDate = lastConsultationDate;
    }
}

