package com.smartappointment.booking;

import com.smartappointment.catalog.StaffLookupService;
import com.smartappointment.schedule.dto.WorkingPeriod;
import java.time.Clock;
import java.time.DayOfWeek;
import java.time.ZoneId;
import java.time.ZonedDateTime;
import java.util.EnumSet;
import java.util.List;
import java.util.Map;
import java.util.Set;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;

/**
 * Appointments that new working hours would leave out (UC-9, UC-10): booked or checked-in, not yet
 * ended, and not inside one of the new periods of their weekday in the organization's time zone.
 * Weekdays missing from the map are not checked.
 */
@Component
class ScheduleConflicts {

  private static final Set<AppointmentStatus> WAITING =
      EnumSet.of(AppointmentStatus.BOOKED, AppointmentStatus.CHECKED_IN);

  private final AppointmentRepository appointmentRepository;
  private final StaffLookupService staffLookupService;
  private final Clock clock;

  ScheduleConflicts(
      AppointmentRepository appointmentRepository,
      StaffLookupService staffLookupService,
      Clock clock) {
    this.appointmentRepository = appointmentRepository;
    this.staffLookupService = staffLookupService;
    this.clock = clock;
  }

  /** For reads: how many appointments the new periods leave out now. */
  int count(Long staffId, ZoneId zone, Map<DayOfWeek, List<WorkingPeriod>> newPeriods) {
    return find(staffId, zone, newPeriods).size();
  }

  /**
   * For writes: locks the staff member's row first, as booking does (ADR-0018), so no appointment
   * is booked outside the new hours between this check and the change.
   */
  @Transactional(propagation = Propagation.MANDATORY)
  List<Appointment> lockAndFind(
      Long staffId, ZoneId zone, Map<DayOfWeek, List<WorkingPeriod>> newPeriods) {
    staffLookupService.lockStaffMember(staffId);
    return find(staffId, zone, newPeriods);
  }

  private List<Appointment> find(
      Long staffId, ZoneId zone, Map<DayOfWeek, List<WorkingPeriod>> newPeriods) {
    return appointmentRepository
        .findByStaffIdAndStatusInAndEndTimeAfterOrderByStartTime(staffId, WAITING, clock.instant())
        .stream()
        .filter(appointment -> !fits(appointment, zone, newPeriods))
        .toList();
  }

  private static boolean fits(
      Appointment appointment, ZoneId zone, Map<DayOfWeek, List<WorkingPeriod>> newPeriods) {
    ZonedDateTime start = appointment.getStartTime().atZone(zone);
    ZonedDateTime end = appointment.getEndTime().atZone(zone);
    List<WorkingPeriod> periods = newPeriods.get(start.getDayOfWeek());
    if (periods == null) {
      return true;
    }
    return start.toLocalDate().equals(end.toLocalDate())
        && periods.stream()
            .anyMatch(period ->
                !start.toLocalTime().isBefore(period.start())
                    && !end.toLocalTime().isAfter(period.end()));
  }
}
