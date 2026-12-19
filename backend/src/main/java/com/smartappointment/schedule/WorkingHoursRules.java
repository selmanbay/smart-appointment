package com.smartappointment.schedule;

import com.smartappointment.common.web.BadRequestException;
import com.smartappointment.schedule.dto.WeeklyHours;
import com.smartappointment.schedule.dto.WorkingHoursInput;
import java.time.DayOfWeek;
import java.time.LocalTime;
import java.util.HashSet;
import java.util.List;
import java.util.Set;

/**
 * Checks a week of working hours before anything is saved, with the same rules as the database
 * constraints ck_working_hours_range and ck_working_hours_break: 400 instead of a failed insert.
 */
final class WorkingHoursRules {

  private WorkingHoursRules() {}

  static List<WeeklyHours> check(List<WorkingHoursInput> inputs) {
    Set<Integer> days = new HashSet<>();
    for (WorkingHoursInput input : inputs) {
      if (!days.add(input.dayOfWeek())) {
        throw new BadRequestException("Day " + input.dayOfWeek() + " is listed twice.");
      }
    }
    return inputs.stream().map(WorkingHoursRules::toWeeklyHours).toList();
  }

  /** start before end (ck_schedule_change_range). */
  static void checkShift(LocalTime start, LocalTime end) {
    if (!start.isBefore(end)) {
      throw new BadRequestException("The start time must be before the end time.");
    }
  }

  private static WeeklyHours toWeeklyHours(WorkingHoursInput input) {
    LocalTime start = LocalTime.parse(input.startTime());
    LocalTime end = LocalTime.parse(input.endTime());
    checkShift(start, end);
    LocalTime breakStart = input.breakStart() == null ? null : LocalTime.parse(input.breakStart());
    LocalTime breakEnd = input.breakEnd() == null ? null : LocalTime.parse(input.breakEnd());
    if ((breakStart == null) != (breakEnd == null)) {
      throw new BadRequestException("Give both break times or neither.");
    }
    boolean isBreakInside =
        breakStart == null
            || breakStart.isBefore(breakEnd)
                && !breakStart.isBefore(start)
                && !breakEnd.isAfter(end);
    if (!isBreakInside) {
      throw new BadRequestException("The break must lie within the working hours.");
    }
    return new WeeklyHours(DayOfWeek.of(input.dayOfWeek()), start, end, breakStart, breakEnd);
  }
}
