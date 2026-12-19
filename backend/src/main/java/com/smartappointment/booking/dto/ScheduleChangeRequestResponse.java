package com.smartappointment.booking.dto;

import com.smartappointment.schedule.ScheduleChangeStatus;
import java.time.OffsetDateTime;

/**
 * A schedule change request with the number of booked appointments it would cancel now (contract:
 * ScheduleChangeRequest, UC-9, UC-10).
 */
public record ScheduleChangeRequestResponse(
    Long requestId,
    Long staffId,
    String staffName,
    int dayOfWeek,
    String newStartTime,
    String newEndTime,
    OffsetDateTime requestedAt,
    ScheduleChangeStatus status,
    OffsetDateTime decidedAt,
    int conflictingAppointmentCount) {}
