package com.smartappointment.feedback.dto;

/**
 * What the feedback rules of SRS 2.5 need about an appointment: who booked it, its organization and
 * whether it is completed.
 */
public record RatedAppointment(
    Long appointmentId, Long customerId, Long organizationId, boolean isCompleted) {}
