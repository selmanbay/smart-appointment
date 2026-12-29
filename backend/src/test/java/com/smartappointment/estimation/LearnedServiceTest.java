package com.smartappointment.estimation;

import static org.assertj.core.api.Assertions.assertThat;

import java.time.Duration;
import org.junit.jupiter.api.Test;

class LearnedServiceTest {

  private static final double WEIGHT = 0.05;

  /** Averages of a gamma distribution with mean 30 and a coefficient of variation of 0.4. */
  private static final double GAMMA_MEAN_LOG = 3.319069;

  private static final double GAMMA_MEAN_SQUARED_LOG = 11.189701;

  @Test
  void theOwnersFigureIsUsedUntilTheFirstCompletedAppointment() {
    LearnedService service = LearnedServices.untrained(30);

    assertThat(service.meanMinutes()).isEqualTo(30);
    assertThat(service.afterService(Duration.ofMinutes(20), WEIGHT).meanMinutes()).isEqualTo(20);
  }

  @Test
  void aRecordingMistakeTeachesNothing() {
    LearnedService service = LearnedServices.steady(30);

    assertThat(service.afterService(Duration.ofSeconds(3), WEIGHT)).isEqualTo(service);
    assertThat(service.afterService(Duration.ofMinutes(151), WEIGHT)).isEqualTo(service);
    assertThat(service.afterService(Duration.ofMinutes(150), WEIGHT)).isNotEqualTo(service);
  }

  @Test
  void theNoShowRateIsTheShareOfFinishedAppointmentsNobodyCameTo() {
    ServiceHistory ninety = new ServiceHistory(90, 30, 3.4, 11.6);

    assertThat(new LearnedService(30, ninety, 10).noShowRate()).isEqualTo(0.1);
    assertThat(LearnedServices.untrained(30).noShowRate()).isZero();
  }

  @Test
  void durationsAreExponentialBelowThirtyMeasurementsAndFittedFromThere() {
    assertThat(familyAfter(29, GAMMA_MEAN_LOG, GAMMA_MEAN_SQUARED_LOG))
        .isEqualTo(DurationFamily.EXPONENTIAL);
    assertThat(familyAfter(30, GAMMA_MEAN_LOG, GAMMA_MEAN_SQUARED_LOG))
        .isEqualTo(DurationFamily.GAMMA);
  }

  @Test
  void aLognormalServiceIsRecognised() {
    // Logarithms with mean 3 and variance 0.25; the mean is exp(3 + 0.25 / 2).
    ServiceHistory history = new ServiceHistory(200, Math.exp(3.125), 3, 9.25);

    assertThat(new LearnedService(30, history, 0).durationDistribution().family())
        .isEqualTo(DurationFamily.LOGNORMAL);
  }

  @Test
  void anExponentialServiceStaysExponential() {
    // For an exponential time with mean 30, the mean of ln x is ln 30 - 0.5772, its variance
    // pi^2/6.
    double meanLog = Math.log(30) - 0.5772157;
    double meanSquaredLog = Math.PI * Math.PI / 6 + meanLog * meanLog;

    assertThat(familyAfter(300, meanLog, meanSquaredLog)).isEqualTo(DurationFamily.EXPONENTIAL);
  }

  private static DurationFamily familyAfter(
      int completedServices, double meanLog, double meanSquaredLog) {
    ServiceHistory history = new ServiceHistory(completedServices, 30, meanLog, meanSquaredLog);
    return new LearnedService(30, history, 0).durationDistribution().family();
  }
}
