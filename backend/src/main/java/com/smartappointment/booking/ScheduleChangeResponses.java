package com.smartappointment.booking;

import com.smartappointment.booking.dto.ScheduleChangeRequestResponse;
import com.smartappointment.schedule.dto.ScheduleChangeView;
import com.smartappointment.schedule.dto.WorkingPeriod;
import java.time.DayOfWeek;
import java.time.Instant;
import java.time.OffsetDateTime;
import java.time.ZoneId;
import java.time.format.DateTimeFormatter;
import java.util.List;
import java.util.Map;

/** {@link ScheduleChangeView} in the contract's shape: times as HH:mm, instants with an offset. */
final class ScheduleChangeResponses {

  private static final DateTimeFormatter TIME_FORMAT = DateTimeFormatter.ofPattern("HH:mm");

  private ScheduleChangeResponses() {}

  /** The request's day with its new shift, for {@link ScheduleConflicts}. */
  static Map<DayOfWeek, List<WorkingPeriod>> newPeriods(ScheduleChangeView view) {
    return Map.of(view.dayOfWeek(), List.of(view.newShift()));
  }

  static ScheduleChangeRequestResponse toResponse(
      ScheduleChangeView view, String staffName, ZoneId zone, int conflictCount) {
    return new ScheduleChangeRequestResponse(
        view.requestId(),
        view.staffId(),
        staffName,
        view.dayOfWeek().getValue(),
        view.newStartTime().format(TIME_FORMAT),
        view.newEndTime().format(TIME_FORMAT),
        inZone(view.requestedAt(), zone),
        view.status(),
        inZone(view.decidedAt(), zone),
        conflictCount);
  }

  private static OffsetDateTime inZone(Instant instant, ZoneId zone) {
    return instant == null ? null : instant.atZone(zone).toOffsetDateTime();
  }
}
