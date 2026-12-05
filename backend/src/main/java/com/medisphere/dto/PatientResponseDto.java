package com.medisphere.dto;

import com.medisphere.entity.Patient;
import com.medisphere.entity.User;

import java.time.LocalDate;
import java.time.Period;
import java.util.UUID;

/**
 * Standard Patient Response DTO returned to Receptionists and Front Desk.
 */
public class PatientResponseDto {

    private UUID id;
    private String patientCode;
    private String firstName;
    private String lastName;
    private String fullName;
    private LocalDate dateOfBirth;
    private Integer age;
    private String gender;
    private String bloodGroup;
    private String phoneNumber;
    private String email;
    private String addressLine;
    private String emergencyContactName;
    private String emergencyContactPhone;
    private String knownAllergies;
    private Boolean isProfileComplete;

    public PatientResponseDto() {
    }

    public static PatientResponseDto fromEntity(Patient p) {
        PatientResponseDto dto = new PatientResponseDto();
        dto.setId(p.getId());
        dto.setPatientCode(p.getPatientCode());
        dto.setDateOfBirth(p.getDateOfBirth());
        if (p.getDateOfBirth() != null) {
            dto.setAge(Period.between(p.getDateOfBirth(), LocalDate.now()).getYears());
        }
        dto.setGender(p.getGender());
        dto.setBloodGroup(p.getBloodGroup());
        dto.setAddressLine(p.getAddressLine());
        dto.setEmergencyContactName(p.getEmergencyContactName());
        dto.setEmergencyContactPhone(p.getEmergencyContactPhone());
        dto.setKnownAllergies(p.getKnownAllergies());

        String firstName = p.getEffectiveFirstName();
        String lastName = p.getEffectiveLastName();
        String fullName = p.getEffectiveFullName();
        String phone = p.getEffectivePhoneNumber();
        dto.setFirstName(!firstName.isEmpty() ? firstName : "Unknown");
        dto.setLastName(!lastName.isEmpty() ? lastName : (!firstName.isEmpty() ? "" : "Patient"));
        dto.setFullName(fullName);
        dto.setEmail(p.getEffectiveEmail());
        dto.setPhoneNumber(phone);
        boolean hasPhone = phone != null && !phone.trim().isBlank();

        boolean complete = hasPhone &&
                dto.getGender() != null && !dto.getGender().equalsIgnoreCase("Unspecified") &&
                dto.getAddressLine() != null && !dto.getAddressLine().trim().isBlank() &&
                dto.getEmergencyContactName() != null && !dto.getEmergencyContactName().trim().isBlank() &&
                dto.getEmergencyContactPhone() != null && !dto.getEmergencyContactPhone().trim().isBlank();
        dto.setIsProfileComplete(complete);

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

    public String getFirstName() {
        return firstName;
    }

    public void setFirstName(String firstName) {
        this.firstName = firstName;
    }

    public String getLastName() {
        return lastName;
    }

    public void setLastName(String lastName) {
        this.lastName = lastName;
    }

    public String getFullName() {
        return fullName;
    }

    public void setFullName(String fullName) {
        this.fullName = fullName;
    }

    public LocalDate getDateOfBirth() {
        return dateOfBirth;
    }

    public void setDateOfBirth(LocalDate dateOfBirth) {
        this.dateOfBirth = dateOfBirth;
    }

    public Integer getAge() {
        return age;
    }

    public void setAge(Integer age) {
        this.age = age;
    }

    public String getGender() {
        return gender;
    }

    public void setGender(String gender) {
        this.gender = gender;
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

    public String getEmail() {
        return email;
    }

    public void setEmail(String email) {
        this.email = email;
    }

    public String getAddressLine() {
        return addressLine;
    }

    public void setAddressLine(String addressLine) {
        this.addressLine = addressLine;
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

    public String getKnownAllergies() {
        return knownAllergies;
    }

    public void setKnownAllergies(String knownAllergies) {
        this.knownAllergies = knownAllergies;
    }

    public Boolean getIsProfileComplete() {
        return isProfileComplete;
    }

    public void setIsProfileComplete(Boolean isProfileComplete) {
        this.isProfileComplete = isProfileComplete;
    }
}
