package com.medisphere.dto;

import jakarta.validation.constraints.AssertTrue;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

/**
 * Request payload for staff provisioning by Receptionist / Operations administration.
 * Captures comprehensive Personal, Professional, and Role-specific metadata.
 */
public class CreateStaffRequestDto {

    // --- Personal Information ---
    @Size(max = 100, message = "First name must not exceed 100 characters")
    private String firstName;

    @Size(max = 100, message = "Middle name must not exceed 100 characters")
    private String middleName;

    @Size(max = 100, message = "Last name must not exceed 100 characters")
    private String lastName;

    @Size(min = 2, max = 150, message = "Full name must be between 2 and 150 characters")
    private String fullName;

    @Pattern(regexp = "^$|^\\d{4}-\\d{2}-\\d{2}$", message = "Date of birth must be in YYYY-MM-DD format")
    private String dateOfBirth;

    @Min(value = 18, message = "Staff member must be at least 18 years old")
    @Max(value = 100, message = "Age must not exceed 100 years")
    private Integer age;

    @Pattern(regexp = "^$|^(?i)(Male|Female|Other|Prefer not to say)$", message = "Gender must be Male, Female, Other, or Prefer not to say")
    private String gender;

    @NotBlank(message = "Personal email address is required")
    @Email(message = "Please provide a valid personal email address")
    private String email;

    @Size(max = 20, message = "Phone number must not exceed 20 characters")
    @Pattern(regexp = "^$|^(?=(?:.*\\d){7,15})[+0-9\\s\\-()]{7,20}$", message = "Phone number must contain 7 to 15 digits and only +, digits, spaces, hyphens, or parentheses")
    private String phoneNumber;

    @Size(max = 20, message = "Alternate phone number must not exceed 20 characters")
    @Pattern(regexp = "^$|^(?=(?:.*\\d){7,15})[+0-9\\s\\-()]{7,20}$", message = "Alternate phone number must contain 7 to 15 digits and only +, digits, spaces, hyphens, or parentheses")
    private String alternatePhoneNumber;

    @Size(max = 250, message = "Residential address must not exceed 250 characters")
    private String residentialAddress;

    @Size(max = 150, message = "Emergency contact must not exceed 150 characters")
    private String emergencyContact;

    // --- Professional Information ---
    @NotBlank(message = "Staff ID is required")
    @Pattern(regexp = "^[A-Za-z0-9\\-_]{3,20}$", message = "Staff ID must be 3-20 alphanumeric characters (e.g., DOC-1001, REC-1001, LAB-1001)")
    private String staffId;

    @NotBlank(message = "Department is required")
    @Size(min = 2, max = 100, message = "Department must be between 2 and 100 characters")
    private String department;

    @NotBlank(message = "Role assignment is required")
    private String role;

    @Size(max = 120, message = "Specialization must not exceed 120 characters")
    private String specialization;

    @Size(max = 150, message = "Qualifications must not exceed 150 characters")
    private String qualifications;

    @Min(value = 0, message = "Years of experience cannot be negative")
    @Max(value = 70, message = "Years of experience cannot exceed 70")
    private Integer yearsOfExperience;

    @Size(max = 50, message = "License number must not exceed 50 characters")
    private String licenseNumber;

    @Pattern(regexp = "^$|^\\d{4}-\\d{2}-\\d{2}$", message = "Joining date must be in YYYY-MM-DD format")
    private String joiningDate;

    @Size(max = 50, message = "Employment type must not exceed 50 characters")
    private String employmentType;

    // --- Role-Specific Additional Fields ---
    // For Doctor
    @DecimalMin(value = "0.0", inclusive = true, message = "Consultation fee cannot be negative")
    private Double consultationFee;

    @Size(max = 120, message = "Consultation timings must not exceed 120 characters")
    private String consultationTimings;

    // For Laboratory Staff
    @Size(max = 200, message = "Lab responsibilities must not exceed 200 characters")
    private String labResponsibilities;

    // For Receptionist
    @Size(max = 120, message = "Work shift must not exceed 120 characters")
    private String workShift;

    // Optional override or pre-calculated official login ID
    @Email(message = "Official login ID must be a valid email address")
    private String officialLoginId;

    @Size(max = 500, message = "Notes must not exceed 500 characters")
    private String notes;

    public CreateStaffRequestDto() {
    }

    public CreateStaffRequestDto(String fullName, String email, String phoneNumber, String staffId, String department, String role) {
        this.fullName = fullName;
        this.email = email;
        this.phoneNumber = phoneNumber;
        this.staffId = staffId;
        this.department = department;
        this.role = role;
    }

    @AssertTrue(message = "Staff full name (or first name) is required")
    public boolean isNameProvided() {
        return (fullName != null && !fullName.trim().isBlank())
                || (firstName != null && !firstName.trim().isBlank());
    }

    // Getters and Setters

    public String getFirstName() {
        if (firstName != null && !firstName.isBlank()) {
            return firstName.trim();
        }
        if (fullName != null && !fullName.isBlank()) {
            String[] parts = fullName.trim().split("\\s+", 2);
            return parts[0];
        }
        return "Staff";
    }

    public void setFirstName(String firstName) {
        this.firstName = firstName;
    }

    public String getMiddleName() {
        return middleName;
    }

    public void setMiddleName(String middleName) {
        this.middleName = middleName;
    }

    public String getLastName() {
        if (lastName != null && !lastName.isBlank()) {
            return lastName.trim();
        }
        if (fullName != null && !fullName.isBlank()) {
            String[] parts = fullName.trim().split("\\s+", 2);
            return parts.length > 1 ? parts[1] : "";
        }
        return "";
    }

    public void setLastName(String lastName) {
        this.lastName = lastName;
    }

    public String getFullName() {
        if (fullName != null && !fullName.isBlank()) {
            return fullName.trim();
        }
        StringBuilder sb = new StringBuilder();
        if (firstName != null) sb.append(firstName.trim());
        if (middleName != null && !middleName.isBlank()) sb.append(" ").append(middleName.trim());
        if (lastName != null && !lastName.isBlank()) sb.append(" ").append(lastName.trim());
        return sb.toString().trim();
    }

    public void setFullName(String fullName) {
        this.fullName = fullName;
    }

    public String getDateOfBirth() {
        return dateOfBirth;
    }

    public void setDateOfBirth(String dateOfBirth) {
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

    public String getEmail() {
        return email;
    }

    public void setEmail(String email) {
        this.email = email != null ? email.trim() : null;
    }

    public String getPhoneNumber() {
        return phoneNumber;
    }

    public void setPhoneNumber(String phoneNumber) {
        this.phoneNumber = phoneNumber != null ? phoneNumber.trim() : null;
    }

    public String getAlternatePhoneNumber() {
        return alternatePhoneNumber;
    }

    public void setAlternatePhoneNumber(String alternatePhoneNumber) {
        this.alternatePhoneNumber = alternatePhoneNumber;
    }

    public String getResidentialAddress() {
        return residentialAddress;
    }

    public void setResidentialAddress(String residentialAddress) {
        this.residentialAddress = residentialAddress;
    }

    public String getEmergencyContact() {
        return emergencyContact;
    }

    public void setEmergencyContact(String emergencyContact) {
        this.emergencyContact = emergencyContact;
    }

    public String getStaffId() {
        return staffId;
    }

    public void setStaffId(String staffId) {
        this.staffId = staffId != null ? staffId.trim() : null;
    }

    public String getDepartment() {
        return department;
    }

    public void setDepartment(String department) {
        this.department = department;
    }

    public String getRole() {
        return role;
    }

    public void setRole(String role) {
        this.role = role;
    }

    public String getSpecialization() {
        return specialization;
    }

    public void setSpecialization(String specialization) {
        this.specialization = specialization;
    }

    public String getQualifications() {
        return qualifications;
    }

    public void setQualifications(String qualifications) {
        this.qualifications = qualifications;
    }

    public Integer getYearsOfExperience() {
        return yearsOfExperience;
    }

    public void setYearsOfExperience(Integer yearsOfExperience) {
        this.yearsOfExperience = yearsOfExperience;
    }

    public String getLicenseNumber() {
        return licenseNumber;
    }

    public void setLicenseNumber(String licenseNumber) {
        this.licenseNumber = licenseNumber;
    }

    public String getJoiningDate() {
        return joiningDate;
    }

    public void setJoiningDate(String joiningDate) {
        this.joiningDate = joiningDate;
    }

    public String getEmploymentType() {
        return employmentType;
    }

    public void setEmploymentType(String employmentType) {
        this.employmentType = employmentType;
    }

    public Double getConsultationFee() {
        return consultationFee;
    }

    public void setConsultationFee(Double consultationFee) {
        this.consultationFee = consultationFee;
    }

    public String getConsultationTimings() {
        return consultationTimings;
    }

    public void setConsultationTimings(String consultationTimings) {
        this.consultationTimings = consultationTimings;
    }

    public String getLabResponsibilities() {
        return labResponsibilities;
    }

    public void setLabResponsibilities(String labResponsibilities) {
        this.labResponsibilities = labResponsibilities;
    }

    public String getWorkShift() {
        return workShift;
    }

    public void setWorkShift(String workShift) {
        this.workShift = workShift;
    }

    public String getOfficialLoginId() {
        return officialLoginId;
    }

    public void setOfficialLoginId(String officialLoginId) {
        this.officialLoginId = officialLoginId;
    }

    public String getNotes() {
        return notes;
    }

    public void setNotes(String notes) {
        this.notes = notes;
    }
}
