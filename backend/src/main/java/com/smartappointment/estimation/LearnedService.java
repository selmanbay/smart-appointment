package com.smartappointment.estimation;

import java.time.Duration;

/**
 * A service as the waiting estimate sees it: how long it takes and how often its customers do not
 * come. {@code expectedMinutes} is the owner's figure, used until the first completed appointment
 * (ADR-0017).
 */
public record LearnedService(int expectedMinutes, ServiceHistory history, int noShows) {

  /** With fewer measured appointments the choice between distributions is mostly chance. */
  static final int FEWEST_FOR_A_FIT = 30;

  private static final Duration SHORTEST_SERVICE = Duration.ofMinutes(1);
  private static final int LONGEST_TIMES_MEAN = 5;
  private static final int SECONDS_PER_MINUTE = 60;

  public double meanMinutes() {
    return history.completedServices() == 0 ? expectedMinutes : history.meanMinutes();
  }

  public Duration meanDuration() {
    return Duration.ofSeconds(Math.round(meanMinutes() * SECONDS_PER_MINUTE));
  }

  /** No-shows among the appointments that were not cancelled and are over; 0 before the first. */
  public double noShowRate() {
    int finished = noShows + history.completedServices();
    return finished == 0 ? 0 : (double) noShows / finished;
  }

  /** Exponential until there are enough measurements to choose the best-fitting distribution. */
  public DurationDistribution durationDistribution() {
    return history.completedServices() < FEWEST_FOR_A_FIT
        ? DurationFit.exponential(meanMinutes())
        : DurationFit.best(history);
  }

  /**
   * SRS Eq. 3 after a completed appointment. A recording mistake teaches nothing: an appointment
   * closed within a minute, or one left open for more than five times the usual duration.
   */
  public LearnedService afterService(Duration measured, double lastServiceWeight) {
    boolean isMistake =
        measured.compareTo(SHORTEST_SERVICE) < 0
            || measured.compareTo(meanDuration().multipliedBy(LONGEST_TIMES_MEAN)) > 0;
    return isMistake
        ? this
        : new LearnedService(expectedMinutes, history.with(measured, lastServiceWeight), noShows);
  }
}
