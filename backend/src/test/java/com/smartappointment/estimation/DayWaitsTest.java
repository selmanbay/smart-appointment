package com.smartappointment.estimation;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.within;

import java.time.Duration;
import java.time.Instant;
import java.util.List;
import java.util.stream.IntStream;
import org.junit.jupiter.api.Test;

/** SRS Eq. 4 with the distribution of the service time (F9). */
class DayWaitsTest {

  private static final Instant NINE = Instant.parse("2026-12-01T07:00:00Z");
  private static final LearnedService THIRTY_MINUTES = LearnedServices.steady(30);
  private static final LearnedService FORTY_MINUTES = LearnedServices.steady(40);

  @Test
  void aSteadyServiceGivesTheWaitsOfEq4() {
    DayWaits waits =
        day(expected(0, FORTY_MINUTES), expected(30, FORTY_MINUTES), expected(60, FORTY_MINUTES));

    assertThat(minutes(waits.waitOf(0))).isZero();
    assertThat(minutes(waits.waitOf(1))).isCloseTo(10, within(0.1));
    assertThat(minutes(waits.waitOf(2))).isCloseTo(20, within(0.1));
    assertThat(minutes(waits.waitAt(atMinute(90)))).isCloseTo(30, within(0.2));
    assertThat(minutes(waits.waitAt(atMinute(180)))).isCloseTo(0, within(0.01));
  }

  @Test
  void anExponentialServiceFollowsTheKnownFormula() {
    // E[max(0, X - s)] = m * exp(-s / m) for one exponential service with mean m.
    DayWaits waits = day(expected(0, LearnedServices.untrained(30)));

    assertThat(minutes(waits.waitAt(atMinute(30)))).isCloseTo(30 * Math.exp(-1), within(0.05));
  }

  @Test
  void variableServicesAndNoShowsMatchThreeMillionSimulatedDays() {
    // Gamma, mean 30, coefficient of variation 0.4, 10% no-shows, a booking every 30 minutes.
    LearnedService service =
        new LearnedService(30, new ServiceHistory(90, 30, 3.319069, 11.189701), 10);
    List<QueuedAppointment> queue =
        IntStream.range(0, 8).mapToObj(index -> expected(30 * index, service)).toList();
    DayWaits waits = DayWaits.forQueue(queue, 1, NINE);
    double[] simulated = {0, 4.25, 6.99, 9.04, 10.67, 12.03, 13.19, 14.20};

    for (int position = 0; position < simulated.length; position++) {
      assertThat(minutes(waits.waitOf(position))).isCloseTo(simulated[position], within(0.1));
    }
  }

  @Test
  void aCustomerWhoHasArrivedIsCertainToBeServed() {
    LearnedService halfNeverCome =
        new LearnedService(
            40, FORTY_MINUTES.history(), FORTY_MINUTES.history().completedServices());

    assertThat(minutes(day(expected(0, halfNeverCome)).waitAt(atMinute(30))))
        .isCloseTo(5, within(0.1));
    assertThat(minutes(day(QueuedAppointment.arrived(NINE, halfNeverCome)).waitAt(atMinute(30))))
        .isCloseTo(10, within(0.1));
  }

  @Test
  void aServiceThatHasStartedCountsWithTheTimeItStillNeeds() {
    assertThat(minutes(day(inServiceFor(30, FORTY_MINUTES)).waitAt(NINE)))
        .isCloseTo(10, within(0.5));
    // An exponential service has no memory: it still needs its full mean.
    assertThat(minutes(day(inServiceFor(20, LearnedServices.untrained(30))).waitAt(NINE)))
        .isCloseTo(30, within(0.6));
    assertThat(minutes(day(inServiceFor(300, FORTY_MINUTES)).waitAt(NINE))).isZero();
  }

  @Test
  void customersBookedForTheSameTimeAreServedFirst() {
    assertThat(minutes(day(expected(0, THIRTY_MINUTES)).waitAt(NINE))).isCloseTo(30, within(0.1));
  }

  @Test
  void overdueCustomersAreServedFromNowOn() {
    // The 08:30 customer is still waiting at 09:00 and has waited 30 minutes already.
    DayWaits waits = day(expected(-30, THIRTY_MINUTES));

    assertThat(minutes(waits.waitOf(0))).isCloseTo(30, within(0.1));
    assertThat(minutes(waits.waitAt(NINE))).isCloseTo(30, within(0.1));
  }

  @Test
  void aStaffMemberWithTwoPlacesIsEstimatedFromMeanDurations() {
    List<QueuedAppointment> queue =
        List.of(
            expected(0, FORTY_MINUTES),
            QueuedAppointment.inService(NINE, FORTY_MINUTES, Duration.ofMinutes(15)),
            expected(0, FORTY_MINUTES));
    DayWaits waits = DayWaits.forQueue(queue, 2, NINE);

    assertThat(waits.waitOf(1)).isZero();
    assertThat(waits.waitOf(2)).isEqualTo(Duration.ofMinutes(25));
    assertThat(waits.waitAt(atMinute(30))).isEqualTo(Duration.ofMinutes(10));
  }

  private static DayWaits day(QueuedAppointment... inStartOrder) {
    return DayWaits.forQueue(List.of(inStartOrder), 1, NINE);
  }

  private static QueuedAppointment expected(int startMinute, LearnedService service) {
    return QueuedAppointment.expected(atMinute(startMinute), service);
  }

  private static QueuedAppointment inServiceFor(int minutes, LearnedService service) {
    return QueuedAppointment.inService(NINE, service, Duration.ofMinutes(minutes));
  }

  private static Instant atMinute(int minute) {
    return NINE.plus(Duration.ofMinutes(minute));
  }

  private static double minutes(Duration wait) {
    return wait.toSeconds() / 60.0;
  }
}
