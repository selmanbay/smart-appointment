package com.smartappointment.estimation;

/** Services with a known history, for tests that need exact waits. */
public final class LearnedServices {

  private static final int MANY = 100;

  private LearnedServices() {}

  /** Always takes {@code minutes}, and every customer comes. */
  public static LearnedService steady(int minutes) {
    double log = Math.log(minutes);
    return new LearnedService(minutes, new ServiceHistory(MANY, minutes, log, log * log), 0);
  }

  /** Nothing measured yet: exponential with the owner's {@code expectedMinutes}. */
  public static LearnedService untrained(int expectedMinutes) {
    return new LearnedService(expectedMinutes, ServiceHistory.NONE, 0);
  }
}
