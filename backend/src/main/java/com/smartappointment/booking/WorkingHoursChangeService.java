package com.smartappointment.booking;

import com.smartappointment.booking.dto.AppointmentResponse;
import com.smartappointment.common.web.ForbiddenException;
import com.smartappointment.schedule.WorkingHoursUpdateService;
import com.smartappointment.schedule.dto.WeeklyHours;
import com.smartappointment.schedule.dto.WorkingHoursInput;
import com.smartappointment.schedule.dto.WorkingHoursResponse;
import com.smartappointment.schedule.dto.WorkingPeriod;
import java.time.DayOfWeek;
import java.util.EnumMap;
import java.util.List;
import java.util.Map;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * Contract operation setWorkingHours (UC-9, UC-12). It lives in booking because it must check the
 * booked appointments, and booking already depends on schedule (ADR-0020).
 */
@Service
public class WorkingHoursChangeService {

  private final StaffScheduleContextLoader contextLoader;
  private final WorkingHoursUpdateService workingHoursUpdateService;
  private final ScheduleConflicts scheduleConflicts;
  private final AppointmentViews appointmentViews;

  WorkingHoursChangeService(
      StaffScheduleContextLoader contextLoader,
      WorkingHoursUpdateService workingHoursUpdateService,
      ScheduleConflicts scheduleConflicts,
      AppointmentViews appointmentViews) {
    this.contextLoader = contextLoader;
    this.workingHoursUpdateService = workingHoursUpdateService;
    this.scheduleConflicts = scheduleConflicts;
    this.appointmentViews = appointmentViews;
  }

  /**
   * The staff member or the owner replaces the week. 409 with the conflicting appointments when a
   * booked one falls outside the new hours; then nothing changes.
   */
  @Transactional
  public List<WorkingHoursResponse> setWorkingHours(
      Long staffId, List<WorkingHoursInput> inputs, Long callerUserId) {
    StaffScheduleContext context = contextLoader.load(staffId, callerUserId);
    if (!context.isStaffMember() && !context.isOwner()) {
      throw new ForbiddenException("Only the staff member or the owner can change these hours.");
    }
    List<WeeklyHours> week = workingHoursUpdateService.checkWeeklyHours(inputs);
    List<Appointment> conflicts =
        scheduleConflicts.lockAndFind(staffId, context.zone(), periodsByDay(week));
    if (!conflicts.isEmpty()) {
      List<AppointmentResponse> views =
          conflicts.stream()
              .map(appointment -> appointmentViews.view(appointment, context.viewer()))
              .toList();
      throw new ScheduleConflictException(views);
    }
    return workingHoursUpdateService.replaceWorkingHours(staffId, week);
  }

  /** Every weekday: its new periods, or none on a day off. */
  private static Map<DayOfWeek, List<WorkingPeriod>> periodsByDay(List<WeeklyHours> week) {
    Map<DayOfWeek, List<WorkingPeriod>> periods = new EnumMap<>(DayOfWeek.class);
    for (DayOfWeek day : DayOfWeek.values()) {
      periods.put(day, List.of());
    }
    week.forEach(day -> periods.put(day.dayOfWeek(), day.periods()));
    return periods;
  }
}
