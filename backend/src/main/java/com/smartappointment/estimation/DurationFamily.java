package com.smartappointment.estimation;

/** The distributions a service time can follow (ADR-0023), with their number of parameters. */
public enum DurationFamily {
  EXPONENTIAL(1),
  GAMMA(2),
  LOGNORMAL(2);

  private final int parameterCount;

  DurationFamily(int parameterCount) {
    this.parameterCount = parameterCount;
  }

  int parameterCount() {
    return parameterCount;
  }
}
