package com.smartappointment.analytics;

import static java.util.stream.Collectors.toMap;

import com.smartappointment.catalog.dto.StaffMemberSummary;
import com.smartappointment.schedule.ScheduleLookupService;
import com.smartappointment.schedule.dto.WorkingPeriod;
import java.time.DayOfWeek;
import java.time.Duration;
import java.time.LocalDate;
import java.util.EnumMap;
import java.util.List;
import java.util.Map;
import org.springframework.stereotype.Component;

/**
 * {@code T_avail} of SRS Eq. 2: a staff member's working time over the days of a period, breaks
 * left out, times the capacity (a staff member with capacity c can serve c appointments at once).
 */
@Component
class AvailableTime {

  private final ScheduleLookupService scheduleLookupService;

  AvailableTime(ScheduleLookupService scheduleLookupService) {
    this.scheduleLookupService = scheduleLookupService;
  }

  /** Each staff member's available time over the period, by staff id. */
  Map<Long, Duration> byStaff(List<StaffMemberSummary> staff, ReportingPeriod period) {
    return staff.stream()
        .collect(
            toMap(
                StaffMemberSummary::staffId,
                member ->
                    between(member.staffId(), member.capacity(), period.from(), period.to())));
  }

  /** Both dates are included. Each weekday's hours are read once. */
  Duration between(Long staffId, int capacity, LocalDate from, LocalDate to) {
    Map<DayOfWeek, Duration> perWeekday = new EnumMap<>(DayOfWeek.class);
    Duration total = Duration.ZERO;
    for (LocalDate day = from; !day.isAfter(to); day = day.plusDays(1)) {
      total =
          total.plus(
              perWeekday.computeIfAbsent(
                  day.getDayOfWeek(), weekday -> workingTime(staffId, weekday)));
    }
    return total.multipliedBy(capacity);
  }

  private Duration workingTime(Long staffId, DayOfWeek weekday) {
    return scheduleLookupService.findWorkingPeriods(staffId, weekday).stream()
        .map(AvailableTime::length)
        .reduce(Duration.ZERO, Duration::plus);
  }

  private static Duration length(WorkingPeriod period) {
    return Duration.between(period.start(), period.end());
  }
}
