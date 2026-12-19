package com.smartappointment.analytics;

import static com.smartappointment.booking.AppointmentStatus.BOOKED;
import static com.smartappointment.booking.AppointmentStatus.CANCELLED;
import static com.smartappointment.booking.AppointmentStatus.COMPLETED;
import static com.smartappointment.booking.AppointmentStatus.NO_SHOW;
import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.within;

import com.smartappointment.analytics.dto.AnalyticsFigures;
import com.smartappointment.booking.AppointmentStatus;
import com.smartappointment.booking.dto.AppointmentRecord;
import java.time.Duration;
import java.time.Instant;
import java.util.ArrayList;
import java.util.List;
import java.util.stream.IntStream;
import org.junit.jupiter.api.Test;

/** SRS 2.6 measured metrics and Eq. 2, worked by hand. */
class WorkloadFiguresTest {

  private static final Instant NINE = Instant.parse("2026-12-01T06:00:00Z");
  private static final Duration SEVEN_HOURS = Duration.ofHours(7);

  @Test
  void ratesFollowSrs26() {
    List<AppointmentRecord> appointments =
        List.of(
            visit(COMPLETED, 0, null, null),
            visit(COMPLETED, 30, null, null),
            visit(NO_SHOW, 60, null, null),
            visit(CANCELLED, 90, null, null),
            visit(BOOKED, 120, null, null));

    AnalyticsFigures figures = WorkloadFigures.calculate(appointments, List.of(), SEVEN_HOURS);

    assertThat(figures.booked()).isEqualTo(5);
    assertThat(figures.completed()).isEqualTo(2);
    assertThat(figures.cancelled()).isEqualTo(1);
    assertThat(figures.noShows()).isEqualTo(1);
    assertThat(figures.cancellationRate()).isEqualTo(0.2);
    assertThat(figures.noShowRate()).isEqualTo(0.25);
  }

  @Test
  void anEmptyPeriodHasZeroRatesAndNoMeasuredFigures() {
    AnalyticsFigures figures = WorkloadFigures.calculate(List.of(), List.of(), SEVEN_HOURS);

    assertThat(figures.booked()).isZero();
    assertThat(figures.cancellationRate()).isZero();
    assertThat(figures.noShowRate()).isZero();
    assertThat(figures.meanWaitMinutes()).isNull();
    assertThat(figures.meanRating()).isNull();
    assertThat(figures.occupancy()).isZero();
  }

  @Test
  void onlyCancelledAppointmentsGiveANoShowRateOfZero() {
    AnalyticsFigures figures =
        WorkloadFigures.calculate(List.of(visit(CANCELLED, 0, null, null)), List.of(), SEVEN_HOURS);

    assertThat(figures.cancellationRate()).isEqualTo(1.0);
    assertThat(figures.noShowRate()).isZero();
  }

  @Test
  void waitIsMeasuredFromTheLaterOfCheckInAndScheduledStart() {
    List<AppointmentRecord> appointments =
        List.of(
            // early arrival: wait counts from the scheduled start, 10 minutes
            visit(COMPLETED, 0, -5, 10),
            // late arrival at +20, served at +26: 6 minutes
            visit(COMPLETED, 60, 20, 26),
            // served before the scheduled start: 0, not negative
            visit(COMPLETED, 120, -10, -2),
            // no check-in recorded: from the scheduled start, 2 minutes
            visit(COMPLETED, 180, null, 2),
            // service never started: not measured
            visit(NO_SHOW, 240, null, null));

    assertThat(WorkloadFigures.meanWaitMinutes(appointments)).isCloseTo(4.5, within(1e-9));
  }

  @Test
  void occupancyIsEq2OverNotCancelledAppointments() {
    // Eq. 2 example: 17 booked 20-minute appointments in 420 minutes give 340 / 420.
    List<AppointmentRecord> appointments =
        new ArrayList<>(
            IntStream.range(0, 17)
                .mapToObj(index -> visit(COMPLETED, index * 20, null, null))
                .toList());
    appointments.add(visit(CANCELLED, 400, null, null));

    assertThat(WorkloadFigures.occupancy(appointments, SEVEN_HOURS))
        .isCloseTo(340.0 / 420.0, within(1e-9));
  }

  @Test
  void occupancyIsCappedAtOneAndUnknownWithoutWorkingTime() {
    List<AppointmentRecord> appointments = List.of(visit(BOOKED, 0, null, null));

    assertThat(WorkloadFigures.occupancy(appointments, Duration.ofMinutes(10))).isEqualTo(1.0);
    assertThat(WorkloadFigures.occupancy(appointments, Duration.ZERO)).isNull();
  }

  @Test
  void meanRatingAveragesTheRatings() {
    AnalyticsFigures figures =
        WorkloadFigures.calculate(
            List.of(), List.of((short) 5, (short) 4, (short) 4), Duration.ZERO);

    assertThat(figures.meanRating()).isCloseTo(13.0 / 3, within(1e-9));
    assertThat(figures.occupancy()).isNull();
  }

  /**
   * A 20-minute appointment {@code startMinute} after nine; check-in and service start are minutes
   * relative to its scheduled start, or null when not recorded.
   */
  private static AppointmentRecord visit(
      AppointmentStatus status, int startMinute, Integer checkInMinute, Integer serviceMinute) {
    Instant start = NINE.plus(Duration.ofMinutes(startMinute));
    return new AppointmentRecord(
        (long) startMinute,
        1L,
        status,
        start,
        start.plus(Duration.ofMinutes(20)),
        checkInMinute == null ? null : start.plus(Duration.ofMinutes(checkInMinute)),
        serviceMinute == null ? null : start.plus(Duration.ofMinutes(serviceMinute)));
  }
}
