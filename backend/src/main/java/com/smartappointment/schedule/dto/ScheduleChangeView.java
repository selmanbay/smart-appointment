package com.smartappointment.schedule.dto;

import com.smartappointment.schedule.ScheduleChangeStatus;
import java.time.DayOfWeek;
import java.time.Instant;
import java.time.LocalTime;

/** A schedule change request as other features read it (UC-9, UC-10). */
public record ScheduleChangeView(
    Long requestId,
    Long staffId,
    DayOfWeek dayOfWeek,
    LocalTime newStartTime,
    LocalTime newEndTime,
    Instant requestedAt,
    ScheduleChangeStatus status,
    Instant decidedAt) {

  /** The new shift of that day, for finding the appointments it leaves out. */
  public WorkingPeriod newShift() {
    return new WorkingPeriod(newStartTime, newEndTime);
  }
}
