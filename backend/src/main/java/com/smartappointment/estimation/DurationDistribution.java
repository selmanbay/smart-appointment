package com.smartappointment.estimation;

/**
 * A fitted service time distribution. The log-density of every {@link DurationFamily} has the form
 * {@code a + b*x + c*ln(x) + d*ln(x)^2}, so one record holds all of them, and its mean over the
 * measured appointments follows from the averages in {@link ServiceHistory}.
 */
public record DurationDistribution(
    DurationFamily family, double constant, double perMinute, double perLog, double perSquaredLog) {

  double density(double minutes) {
    double log = Math.log(minutes);
    return Math.exp(constant + perMinute * minutes + perLog * log + perSquaredLog * log * log);
  }

  /** Akaike information criterion: lower fits better, and an extra parameter has to earn itself. */
  double akaike(ServiceHistory history) {
    double meanLogLikelihood =
        constant
            + perMinute * history.meanMinutes()
            + perLog * history.meanLog()
            + perSquaredLog * history.meanSquaredLog();
    return 2 * family.parameterCount() - 2 * history.completedServices() * meanLogLikelihood;
  }
}
