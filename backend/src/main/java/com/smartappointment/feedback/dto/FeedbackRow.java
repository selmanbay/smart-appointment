package com.smartappointment.feedback.dto;

import java.time.Instant;

/** A stored rating with the names of its staff member and service, as read from the database. */
public record FeedbackRow(
    Long feedbackId,
    Long appointmentId,
    Long organizationId,
    String staffName,
    String serviceName,
    short rating,
    String comment,
    Instant createdAt) {}
