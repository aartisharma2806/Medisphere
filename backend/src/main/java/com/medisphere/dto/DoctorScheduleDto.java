package com.medisphere.dto;

import java.time.LocalDate;
import java.util.List;

/**
 * Doctor Schedule DTO representing booked consultations and available time slots.
 */
public class DoctorScheduleDto {

    private LocalDate date;
    private int totalSlots;
    private int bookedSlots;
    private int availableSlots;
    private List<String> openSlotTimes;
    private List<DoctorAppointmentDto> bookedAppointments;

    public DoctorScheduleDto() {
    }

    public DoctorScheduleDto(LocalDate date, int totalSlots, int bookedSlots, int availableSlots, List<String> openSlotTimes, List<DoctorAppointmentDto> bookedAppointments) {
        this.date = date;
        this.totalSlots = totalSlots;
        this.bookedSlots = bookedSlots;
        this.availableSlots = availableSlots;
        this.openSlotTimes = openSlotTimes;
        this.bookedAppointments = bookedAppointments;
    }

    public LocalDate getDate() {
        return date;
    }

    public void setDate(LocalDate date) {
        this.date = date;
    }

    public int getTotalSlots() {
        return totalSlots;
    }

    public void setTotalSlots(int totalSlots) {
        this.totalSlots = totalSlots;
    }

    public int getBookedSlots() {
        return bookedSlots;
    }

    public void setBookedSlots(int bookedSlots) {
        this.bookedSlots = bookedSlots;
    }

    public int getAvailableSlots() {
        return availableSlots;
    }

    public void setAvailableSlots(int availableSlots) {
        this.availableSlots = availableSlots;
    }

    public List<String> getOpenSlotTimes() {
        return openSlotTimes;
    }

    public void setOpenSlotTimes(List<String> openSlotTimes) {
        this.openSlotTimes = openSlotTimes;
    }

    public List<DoctorAppointmentDto> getBookedAppointments() {
        return bookedAppointments;
    }

    public void setBookedAppointments(List<DoctorAppointmentDto> bookedAppointments) {
        this.bookedAppointments = bookedAppointments;
    }
}

