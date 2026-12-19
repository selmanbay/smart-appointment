package com.smartappointment.booking.dto;

import com.smartappointment.schedule.ScheduleChangeStatus;
import jakarta.validation.constraints.NotNull;

/** Body of POST /schedule-change-requests/{requestId}/decision: APPROVED or REJECTED (UC-10). */
public record ScheduleDecisionRequest(@NotNull ScheduleChangeStatus decision) {}
