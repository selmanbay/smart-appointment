package com.smartappointment.feedback.dto;

import java.time.OffsetDateTime;

/**
 * One customer rating (contract: Feedback); {@code createdAt} carries the organization's offset.
 */
public record FeedbackResponse(
    Long feedbackId,
    Long appointmentId,
    String staffName,
    String serviceName,
    int rating,
    String comment,
    OffsetDateTime createdAt) {}
