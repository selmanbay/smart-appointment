package com.smartappointment.estimation;

/** The logarithm of the gamma function, which the gamma density needs and Java does not have. */
final class LogGamma {

  /** From here on Stirling's series is exact to about ten digits. */
  private static final double SERIES_FROM = 10;

  /** Stirling's series, in odd powers of 1 / argument. */
  private static final double[] SERIES = {1.0 / 12, -1.0 / 360, 1.0 / 1260};

  private LogGamma() {}

  /** A smaller argument is first raised with {@code gamma(x + 1) = x * gamma(x)}. */
  static double valueAt(double argument) {
    double raised = argument;
    double logOfFactors = 0;
    while (raised < SERIES_FROM) {
      logOfFactors += Math.log(raised);
      raised++;
    }
    double value = raised * Math.log(raised) - raised + Math.log(2 * Math.PI / raised) / 2;
    double power = 1 / raised;
    for (double coefficient : SERIES) {
      value += coefficient * power;
      power /= raised * raised;
    }
    return value - logOfFactors;
  }
}
