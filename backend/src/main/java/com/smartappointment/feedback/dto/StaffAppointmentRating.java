package com.smartappointment.feedback.dto;

/** The rating one appointment of a staff member received (SRS F10, F11). */
public record StaffAppointmentRating(Long staffId, short rating) {}
