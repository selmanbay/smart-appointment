package com.smartappointment.estimation;

import static org.assertj.core.api.Assertions.assertThat;

import java.time.Duration;
import java.util.Collections;
import java.util.List;
import org.junit.jupiter.api.Test;

class FullScheduleReplayTest {

  @Test
  void everyAppointmentThatRunsOverDelaysAllTheOnesAfterIt() {
    MeasuredDurations alwaysFourMinutesOver =
        new MeasuredDurations(Collections.nCopies(10, Duration.ofMinutes(34)));

    assertThat(FullScheduleReplay.meanWaitByPosition(alwaysFourMinutesOver, Duration.ofMinutes(30)))
        .containsExactly(
            Duration.ZERO,
            Duration.ofMinutes(4),
            Duration.ofMinutes(8),
            Duration.ofMinutes(12),
            Duration.ofMinutes(16),
            Duration.ofMinutes(20));
  }

  @Test
  void eachMeasuredDurationCountsOnceAtEachPlace() {
    // Runs of 90-minute slots are 100 then 80, and 80 then 100: the second waits 10 or 0 minutes.
    MeasuredDurations measured =
        new MeasuredDurations(List.of(Duration.ofMinutes(100), Duration.ofMinutes(80)));

    assertThat(FullScheduleReplay.meanWaitByPosition(measured, Duration.ofMinutes(90)))
        .containsExactly(Duration.ZERO, Duration.ofMinutes(5));
  }

  @Test
  void aSlotLongerThanTheRunHasNoPlaces() {
    MeasuredDurations measured = new MeasuredDurations(List.of(Duration.ofMinutes(250)));

    assertThat(FullScheduleReplay.meanWaitByPosition(measured, Duration.ofMinutes(240))).isEmpty();
  }
}
