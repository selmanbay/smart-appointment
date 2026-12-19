package com.smartappointment.schedule.dto;

import java.time.DayOfWeek;
import java.time.LocalTime;
import java.util.List;

/** Checked working hours of one weekday; the break is both times or neither (SRS Table 9). */
public record WeeklyHours(
    DayOfWeek dayOfWeek, LocalTime start, LocalTime end, LocalTime breakStart, LocalTime breakEnd) {

  /** The bookable periods of the day, split by the break (SRS Eq. 1, L_j). */
  public List<WorkingPeriod> periods() {
    if (breakStart == null) {
      return List.of(new WorkingPeriod(start, end));
    }
    return List.of(new WorkingPeriod(start, breakStart), new WorkingPeriod(breakEnd, end));
  }
}
