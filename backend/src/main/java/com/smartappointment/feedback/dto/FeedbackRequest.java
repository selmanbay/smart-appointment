package com.smartappointment.feedback.dto;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

/** Body of POST /api/v1/appointments/{appointmentId}/feedback (contract: FeedbackRequest). */
public record FeedbackRequest(
    @NotNull @Min(1) @Max(5) Integer rating, @Size(max = 1000) String comment) {}
