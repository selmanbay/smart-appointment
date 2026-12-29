package com.smartappointment.estimation;

import java.time.Duration;

/**
 * Running averages over a service's completed appointments (SRS Eq. 3, ADR-0023): how many were
 * measured, and the means of the service time in minutes, of its logarithm and of the squared
 * logarithm. These are all that {@link DurationFit} needs, so past appointments are never re-read.
 */
public record ServiceHistory(
    int completedServices, double meanMinutes, double meanLog, double meanSquaredLog) {

  public static final ServiceHistory NONE = new ServiceHistory(0, 0, 0, 0);

  private static final double SECONDS_PER_MINUTE = 60.0;

  /**
   * SRS Eq. 3, {@code d_new = w * d_actual + (1 - w) * d_old} with {@code w = max(1/n, alpha)}: a
   * plain average for the first {@code 1/alpha} services, after which the newest one always weighs
   * {@code lastServiceWeight} and old ones fade out.
   */
  public ServiceHistory with(Duration measured, double lastServiceWeight) {
    int measuredServices = completedServices + 1;
    double weight = Math.max(1.0 / measuredServices, lastServiceWeight);
    double minutes = measured.toSeconds() / SECONDS_PER_MINUTE;
    double log = Math.log(minutes);
    return new ServiceHistory(
        measuredServices,
        moveTowards(minutes, meanMinutes, weight),
        moveTowards(log, meanLog, weight),
        moveTowards(log * log, meanSquaredLog, weight));
  }

  private static double moveTowards(double newest, double previousMean, double weight) {
    return weight * newest + (1 - weight) * previousMean;
  }
}
