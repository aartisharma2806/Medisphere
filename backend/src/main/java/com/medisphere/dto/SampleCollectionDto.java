package com.medisphere.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

/**
 * DTO for recording specimen sample collection.
 */
public class SampleCollectionDto {

    @Size(max = 50, message = "Sample barcode must not exceed 50 characters")
    private String sampleBarcode;

    @NotBlank(message = "Specimen type is required")
    @Size(max = 100, message = "Specimen type must not exceed 100 characters")
    private String specimenType;

    @Size(max = 100, message = "Collector name must not exceed 100 characters")
    private String collectedBy;

    @Size(max = 1000, message = "Notes must not exceed 1000 characters")
    private String notes;

    public SampleCollectionDto() {
    }

    public String getSampleBarcode() {
        return sampleBarcode;
    }

    public void setSampleBarcode(String sampleBarcode) {
        this.sampleBarcode = sampleBarcode;
    }

    public String getSpecimenType() {
        return specimenType;
    }

    public void setSpecimenType(String specimenType) {
        this.specimenType = specimenType;
    }

    public String getCollectedBy() {
        return collectedBy;
    }

    public void setCollectedBy(String collectedBy) {
        this.collectedBy = collectedBy;
    }

    public String getNotes() {
        return notes;
    }

    public void setNotes(String notes) {
        this.notes = notes;
    }
}

