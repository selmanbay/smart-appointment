package com.smartappointment.schedule;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import com.smartappointment.common.web.BadRequestException;
import com.smartappointment.schedule.dto.WeeklyHours;
import com.smartappointment.schedule.dto.WorkingHoursInput;
import com.smartappointment.schedule.dto.WorkingPeriod;
import java.time.DayOfWeek;
import java.time.LocalTime;
import java.util.List;
import org.junit.jupiter.api.Test;

class WorkingHoursRulesTest {

  @Test
  void aDayWithABreakIsSplitIntoTwoPeriods() {
    List<WeeklyHours> week =
        WorkingHoursRules.check(
            List.of(new WorkingHoursInput(1, "09:00", "17:00", "12:00", "13:00")));

    assertThat(week).singleElement().extracting(WeeklyHours::dayOfWeek).isEqualTo(DayOfWeek.MONDAY);
    assertThat(week.getFirst().periods())
        .containsExactly(
            new WorkingPeriod(LocalTime.of(9, 0), LocalTime.of(12, 0)),
            new WorkingPeriod(LocalTime.of(13, 0), LocalTime.of(17, 0)));
  }

  @Test
  void refusesARepeatedDay() {
    List<WorkingHoursInput> inputs =
        List.of(
            new WorkingHoursInput(2, "09:00", "12:00", null, null),
            new WorkingHoursInput(2, "13:00", "17:00", null, null));

    assertThatThrownBy(() -> WorkingHoursRules.check(inputs))
        .isInstanceOf(BadRequestException.class)
        .hasMessageContaining("twice");
  }

  @Test
  void refusesAnEndBeforeTheStart() {
    List<WorkingHoursInput> inputs =
        List.of(new WorkingHoursInput(3, "17:00", "09:00", null, null));

    assertThatThrownBy(() -> WorkingHoursRules.check(inputs))
        .isInstanceOf(BadRequestException.class);
  }

  @Test
  void refusesHalfABreak() {
    List<WorkingHoursInput> inputs =
        List.of(new WorkingHoursInput(4, "09:00", "17:00", "12:00", null));

    assertThatThrownBy(() -> WorkingHoursRules.check(inputs))
        .isInstanceOf(BadRequestException.class)
        .hasMessageContaining("both");
  }

  @Test
  void refusesABreakOutsideTheHours() {
    List<WorkingHoursInput> inputs =
        List.of(new WorkingHoursInput(5, "09:00", "12:00", "13:00", "14:00"));

    assertThatThrownBy(() -> WorkingHoursRules.check(inputs))
        .isInstanceOf(BadRequestException.class)
        .hasMessageContaining("within");
  }
}
