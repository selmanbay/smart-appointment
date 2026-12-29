package com.smartappointment.analytics;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.times;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import com.smartappointment.catalog.dto.StaffMemberSummary;
import com.smartappointment.schedule.ScheduleLookupService;
import com.smartappointment.schedule.dto.WorkingPeriod;
import java.time.DayOfWeek;
import java.time.Duration;
import java.time.LocalDate;
import java.time.LocalTime;
import java.time.ZoneId;
import java.util.List;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

/** T_avail of Eq. 2: working time over the days of the period, breaks out, times capacity. */
@ExtendWith(MockitoExtension.class)
class AvailableTimeTest {

  /** Monday 2026-11-30 to Sunday 2026-12-06. */
  private static final LocalDate MONDAY = LocalDate.of(2026, 11, 30);

  private static final LocalDate SUNDAY = LocalDate.of(2026, 12, 6);

  @Mock private ScheduleLookupService scheduleLookupService;
  @InjectMocks private AvailableTime availableTime;

  @Test
  void weekdaysWithBreaksAddUpAndWeekendsAreOff() {
    givenWeekdays9To17WithLunch();

    // 7 working hours a weekday, 5 weekdays
    assertThat(availableTime.between(1L, 1, MONDAY, SUNDAY)).isEqualTo(Duration.ofHours(35));
  }

  @Test
  void capacityMultipliesTheTime() {
    givenWeekdays9To17WithLunch();

    assertThat(availableTime.between(1L, 2, MONDAY, MONDAY)).isEqualTo(Duration.ofHours(14));
  }

  @Test
  void eachWeekdayIsReadOnceAcrossSeveralWeeks() {
    givenWeekdays9To17WithLunch();

    availableTime.between(1L, 1, MONDAY, MONDAY.plusWeeks(3));

    verify(scheduleLookupService, times(1)).findWorkingPeriods(1L, DayOfWeek.MONDAY);
  }

  @Test
  void byStaffKeysEachMembersTime() {
    givenWeekdays9To17WithLunch();
    ReportingPeriod period = ReportingPeriod.between(MONDAY, MONDAY, ZoneId.of("UTC"));

    assertThat(
            availableTime.byStaff(
                List.of(new StaffMemberSummary(1L, "Maya Chen", "Advisor", null, 1)), period))
        .containsEntry(1L, Duration.ofHours(7));
  }

  private void givenWeekdays9To17WithLunch() {
    when(scheduleLookupService.findWorkingPeriods(any(), any()))
        .thenAnswer(call -> {
          DayOfWeek day = call.getArgument(1);
          boolean isWeekend = day == DayOfWeek.SATURDAY || day == DayOfWeek.SUNDAY;
          return isWeekend
              ? List.of()
              : List.of(
                  new WorkingPeriod(LocalTime.of(9, 0), LocalTime.of(12, 0)),
                  new WorkingPeriod(LocalTime.of(13, 0), LocalTime.of(17, 0)));
        });
  }
}
