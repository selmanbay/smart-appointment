package com.smartappointment.booking;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

import com.smartappointment.catalog.StaffLookupService;
import com.smartappointment.schedule.dto.WorkingPeriod;
import java.time.Clock;
import java.time.DayOfWeek;
import java.time.Duration;
import java.time.Instant;
import java.time.LocalDateTime;
import java.time.LocalTime;
import java.time.ZoneId;
import java.util.List;
import java.util.Map;
import org.junit.jupiter.api.Test;

class ScheduleConflictsTest {

  private static final ZoneId ISTANBUL = ZoneId.of("Europe/Istanbul");
  private static final long STAFF_ID = 3L;
  // Monday 2026-12-21 and Tuesday 2026-12-22.
  private static final LocalDateTime MONDAY = LocalDateTime.of(2026, 12, 21, 0, 0);
  private static final Instant NOW = MONDAY.minusDays(1).atZone(ISTANBUL).toInstant();

  private final AppointmentRepository appointmentRepository = mock(AppointmentRepository.class);
  private final ScheduleConflicts scheduleConflicts =
      new ScheduleConflicts(
          appointmentRepository, mock(StaffLookupService.class), Clock.fixed(NOW, ISTANBUL));

  @Test
  void findsOnlyTheAppointmentsOutsideTheNewHoursOfTheirDay() {
    Appointment morning = appointmentAt(MONDAY.withHour(9));
    Appointment afternoon = appointmentAt(MONDAY.withHour(15));
    Appointment tuesday = appointmentAt(MONDAY.plusDays(1).withHour(15));
    givenAppointments(morning, afternoon, tuesday);
    Map<DayOfWeek, List<WorkingPeriod>> mondayMorning =
        Map.of(
            DayOfWeek.MONDAY, List.of(new WorkingPeriod(LocalTime.of(9, 0), LocalTime.of(12, 0))));

    assertThat(scheduleConflicts.lockAndFind(STAFF_ID, ISTANBUL, mondayMorning))
        .containsExactly(afternoon);
  }

  @Test
  void aDayOffLeavesEveryAppointmentOfThatDayOut() {
    Appointment morning = appointmentAt(MONDAY.withHour(9));
    givenAppointments(morning);

    assertThat(scheduleConflicts.count(STAFF_ID, ISTANBUL, Map.of(DayOfWeek.MONDAY, List.of())))
        .isEqualTo(1);
  }

  @Test
  void anAppointmentOverlappingTheNewEndIsAConflict() {
    Appointment lateMorning = appointmentAt(MONDAY.withHour(11).withMinute(45));
    givenAppointments(lateMorning);
    Map<DayOfWeek, List<WorkingPeriod>> mondayMorning =
        Map.of(
            DayOfWeek.MONDAY, List.of(new WorkingPeriod(LocalTime.of(9, 0), LocalTime.of(12, 0))));

    assertThat(scheduleConflicts.count(STAFF_ID, ISTANBUL, mondayMorning)).isEqualTo(1);
  }

  private void givenAppointments(Appointment... appointments) {
    when(appointmentRepository.findByStaffIdAndStatusInAndEndTimeAfterOrderByStartTime(
            eq(STAFF_ID), any(), eq(NOW)))
        .thenReturn(List.of(appointments));
  }

  private static Appointment appointmentAt(LocalDateTime localStart) {
    Instant start = localStart.atZone(ISTANBUL).toInstant();
    Appointment appointment = new Appointment(9L, STAFF_ID, 1L, start);
    appointment.setEndTime(start.plus(Duration.ofMinutes(30)));
    return appointment;
  }
}
