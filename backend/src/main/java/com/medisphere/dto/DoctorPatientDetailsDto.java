package com.medisphere.dto;

import java.util.List;

/**
 * Detailed clinical patient record for the Doctor workspace.
 */
public class DoctorPatientDetailsDto {

    private DoctorPatientSummaryDto patient;
    private List<DoctorAppointmentDto> appointments;
    private List<ConsultationResponseDto> consultations;
    private List<PrescriptionResponseDto> prescriptions;
    private List<LabReportResponseDto> labReports;

    public DoctorPatientDetailsDto() {
    }

    public DoctorPatientDetailsDto(
            DoctorPatientSummaryDto patient,
            List<DoctorAppointmentDto> appointments,
            List<ConsultationResponseDto> consultations,
            List<PrescriptionResponseDto> prescriptions,
            List<LabReportResponseDto> labReports) {
        this.patient = patient;
        this.appointments = appointments;
        this.consultations = consultations;
        this.prescriptions = prescriptions;
        this.labReports = labReports;
    }

    public DoctorPatientSummaryDto getPatient() {
        return patient;
    }

    public void setPatient(DoctorPatientSummaryDto patient) {
        this.patient = patient;
    }

    public List<DoctorAppointmentDto> getAppointments() {
        return appointments;
    }

    public void setAppointments(List<DoctorAppointmentDto> appointments) {
        this.appointments = appointments;
    }

    public List<ConsultationResponseDto> getConsultations() {
        return consultations;
    }

    public void setConsultations(List<ConsultationResponseDto> consultations) {
        this.consultations = consultations;
    }

    public List<PrescriptionResponseDto> getPrescriptions() {
        return prescriptions;
    }

    public void setPrescriptions(List<PrescriptionResponseDto> prescriptions) {
        this.prescriptions = prescriptions;
    }

    public List<LabReportResponseDto> getLabReports() {
        return labReports;
    }

    public void setLabReports(List<LabReportResponseDto> labReports) {
        this.labReports = labReports;
    }
}

