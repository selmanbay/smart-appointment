package com.smartappointment.analytics;

import static com.smartappointment.booking.AppointmentStatus.COMPLETED;
import static com.smartappointment.booking.AppointmentStatus.NO_SHOW;
import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.within;

import com.smartappointment.booking.AppointmentStatus;
import com.smartappointment.booking.dto.AppointmentRecord;
import java.time.Duration;
import java.time.Instant;
import java.util.List;
import java.util.Map;
import org.junit.jupiter.api.Test;

/** Estimated (Eq. 4) against measured (SRS 2.6) waits, worked by hand. */
class EstimationAccuracyTest {

  private static final Instant NINE = Instant.parse("2026-12-01T06:00:00Z");

  @Test
  void comparesOnlyAppointmentsWithAnEstimateAndAMeasuredWait() {
    List<AppointmentRecord> appointments =
        List.of(
            // measured 10, estimated 4: off by 6
            served(1L, 0, 10),
            // measured 2, estimated 5: off by 3
            served(2L, 30, 2),
            // not served: no measured wait
            record(3L, NO_SHOW, 60, null),
            // served but never estimated (e.g. booked on a day off)
            served(4L, 90, 7));
    Map<Long, Duration> estimates = Map.of(1L, minutes(4), 2L, minutes(5), 3L, minutes(9));

    assertThat(EstimationAccuracy.meanEstimatedWaitMinutes(appointments, estimates))
        .isCloseTo(4.5, within(1e-9));
    assertThat(EstimationAccuracy.meanErrorMinutes(appointments, estimates))
        .isCloseTo(4.5, within(1e-9));
  }

  @Test
  void aPerfectEstimateHasNoError() {
    List<AppointmentRecord> appointments = List.of(served(1L, 0, 3), served(2L, 30, 0));

    assertThat(
            EstimationAccuracy.meanErrorMinutes(
                appointments, Map.of(1L, minutes(3), 2L, Duration.ZERO)))
        .isZero();
  }

  @Test
  void nothingToCompareIsUnknown() {
    List<AppointmentRecord> appointments = List.of(record(1L, NO_SHOW, 0, null));

    assertThat(EstimationAccuracy.meanEstimatedWaitMinutes(appointments, Map.of(1L, minutes(2))))
        .isNull();
    assertThat(EstimationAccuracy.meanErrorMinutes(List.of(), Map.of())).isNull();
  }

  private static AppointmentRecord served(long id, int startMinute, int waitMinutes) {
    return record(id, COMPLETED, startMinute, waitMinutes);
  }

  private static AppointmentRecord record(
      long id, AppointmentStatus status, int startMinute, Integer waitMinutes) {
    Instant start = NINE.plus(minutes(startMinute));
    return new AppointmentRecord(
        id,
        1L,
        1L,
        status,
        start,
        start.plus(minutes(20)),
        start,
        waitMinutes == null ? null : start.plus(minutes(waitMinutes)),
        null);
  }

  private static Duration minutes(int minutes) {
    return Duration.ofMinutes(minutes);
  }
}
