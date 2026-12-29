package com.smartappointment.estimation;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.within;

import org.junit.jupiter.api.Test;

/** Fitted densities against values worked out from the textbook formulas. */
class DurationFitTest {

  @Test
  void theExponentialDensityHasTheServiceRate() {
    // mu * exp(-mu * x) with mu = 1/30, at 30 minutes.
    assertThat(DurationFit.exponential(30).density(30)).isCloseTo(Math.exp(-1) / 30, within(1e-12));
  }

  @Test
  void theGammaFitFindsShapeAndScale() {
    // Shape 4 and scale 5: mean 20, mean of ln x = digamma(4) + ln 5.
    ServiceHistory history = new ServiceHistory(200, 20, 2.8655556, 8.5);

    // x^3 * exp(-x / 5) / (3! * 5^4) at 20.
    assertThat(DurationFit.gamma(history).density(20))
        .isCloseTo(8000 * Math.exp(-4) / 3750, within(1e-4));
  }

  @Test
  void theLognormalFitFindsMeanAndVarianceOfTheLogarithm() {
    ServiceHistory history = new ServiceHistory(200, Math.exp(3.125), 3, 9.25);
    double median = Math.exp(3);

    assertThat(DurationFit.lognormal(history).density(median))
        .isCloseTo(1 / (median * 0.5 * Math.sqrt(2 * Math.PI)), within(1e-9));
  }

  @Test
  void equalDurationsStillGiveAProperDistribution() {
    DurationDistribution distribution = LearnedServices.steady(30).durationDistribution();

    assertThat(distribution.density(30)).isFinite().isGreaterThan(0.2);
    assertThat(distribution.density(45)).isLessThan(1e-6);
  }

  @Test
  void theLogarithmOfTheGammaFunctionMatchesKnownValues() {
    assertThat(LogGamma.valueAt(1)).isCloseTo(0, within(1e-9));
    assertThat(LogGamma.valueAt(5)).isCloseTo(Math.log(24), within(1e-9));
    assertThat(LogGamma.valueAt(0.5)).isCloseTo(Math.log(Math.sqrt(Math.PI)), within(1e-9));
  }
}
