package com.medisphere.dto;

import com.medisphere.entity.Patient;
import com.medisphere.entity.User;

import java.time.LocalDate;
import java.time.OffsetDateTime;
import java.time.Period;
import java.util.UUID;

/**
 * Patient summary for the Laboratory workspace.
 * Only presents patient identity, contact, blood group, age, and diagnostic test counts.
 */
public class LabPatientSummaryDto {

    private UUID id;
    private String patientCode;
    private String fullName;
    private String gender;
    private Integer age;
    private String bloodGroup;
    private String phoneNumber;
    private long totalTests;
    private OffsetDateTime lastTestDate;

    public LabPatientSummaryDto() {
    }

    public static LabPatientSummaryDto fromEntity(Patient p, long totalTests, OffsetDateTime lastTestDate) {
        LabPatientSummaryDto dto = new LabPatientSummaryDto();
        dto.setId(p.getId());
        dto.setPatientCode(p.getPatientCode());
        dto.setGender(p.getGender());
        dto.setBloodGroup(p.getBloodGroup());
        dto.setTotalTests(totalTests);
        dto.setLastTestDate(lastTestDate);

        if (p.getDateOfBirth() != null) {
            dto.setAge(Period.between(p.getDateOfBirth(), LocalDate.now()).getYears());
        }

        String fullName = p.getEffectiveFullName();
        dto.setFullName("Unknown Patient".equals(fullName) ? "Patient " + p.getPatientCode() : fullName);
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

    public String getBloodGroup() {
        return bloodGroup;
    }

    public void setBloodGroup(String bloodGroup) {
        this.bloodGroup = bloodGroup;
    }

    public String getPhoneNumber() {
        return phoneNumber;
    }

    public void setPhoneNumber(String phoneNumber) {
        this.phoneNumber = phoneNumber;
    }

    public long getTotalTests() {
        return totalTests;
    }

    public void setTotalTests(long totalTests) {
        this.totalTests = totalTests;
    }

    public OffsetDateTime getLastTestDate() {
        return lastTestDate;
    }

    public void setLastTestDate(OffsetDateTime lastTestDate) {
        this.lastTestDate = lastTestDate;
    }
}

