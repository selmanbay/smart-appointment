package com.smartappointment.estimation;

import java.util.Comparator;
import java.util.stream.Stream;

/** Fits the service time distributions to a service's measured appointments (ADR-0023). */
public final class DurationFit {

  /** A coefficient of variation of about 5%: below it a minute grid cannot tell durations apart. */
  private static final double SMALLEST_LOG_VARIANCE = 0.0025;

  private static final double THOM_CORRECTION = 2.0 / 3;

  private DurationFit() {}

  /** The one with the lowest AIC. */
  public static DurationDistribution best(ServiceHistory history) {
    return Stream.of(exponential(history.meanMinutes()), gamma(history), lognormal(history))
        .min(Comparator.comparingDouble(distribution -> distribution.akaike(history)))
        .orElseThrow();
  }

  /** {@code ln f(x) = ln(mu) - mu * x} with the rate {@code mu = 1 / mean}. */
  public static DurationDistribution exponential(double meanMinutes) {
    return new DurationDistribution(
        DurationFamily.EXPONENTIAL, -Math.log(meanMinutes), -1 / meanMinutes, 0, 0);
  }

  /** Maximum likelihood, with Thom's closed form for the shape. */
  static DurationDistribution gamma(ServiceHistory history) {
    double spread =
        Math.max(2 * (Math.log(history.meanMinutes()) - history.meanLog()), SMALLEST_LOG_VARIANCE);
    double shape = (1 + Math.sqrt(1 + THOM_CORRECTION * spread)) / (2 * spread);
    double scale = history.meanMinutes() / shape;
    return new DurationDistribution(
        DurationFamily.GAMMA,
        -shape * Math.log(scale) - LogGamma.valueAt(shape),
        -1 / scale,
        shape - 1,
        0);
  }

  /** Maximum likelihood: mean and variance of the logarithms. */
  static DurationDistribution lognormal(ServiceHistory history) {
    double meanLog = history.meanLog();
    double variance = Math.max(history.meanSquaredLog() - meanLog * meanLog, SMALLEST_LOG_VARIANCE);
    return new DurationDistribution(
        DurationFamily.LOGNORMAL,
        -Math.log(2 * Math.PI * variance) / 2 - meanLog * meanLog / (2 * variance),
        0,
        meanLog / variance - 1,
        -1 / (2 * variance));
  }
}
