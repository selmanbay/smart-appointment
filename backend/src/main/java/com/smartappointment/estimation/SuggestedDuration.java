package com.smartappointment.estimation;

import java.time.Duration;
import java.util.OptionalInt;
import java.util.stream.IntStream;

/** The service duration that fits what appointments really take (ADR-0022). */
public final class SuggestedDuration {

  static final int FEWEST_MEASURED = 30;

  private static final int STEP_MINUTES = 5;
  private static final Duration LONGEST_MEAN_WAIT = Duration.ofMinutes(5);

  /** Longer slots have no second appointment in the run that could be delayed. */
  private static final Duration LONGEST_SLOT = FullScheduleReplay.RUN_LENGTH.dividedBy(2);

  private SuggestedDuration() {}

  /**
   * The shortest duration, in steps of five minutes, at which nobody in a fully booked run waits
   * more than {@link #LONGEST_MEAN_WAIT} on average. Empty when the current duration is that good
   * and no shorter one is, or when too few appointments were measured.
   */
  public static OptionalInt minutes(
      MeasuredDurations measured, int currentMinutes, Duration buffer) {
    if (measured.count() < FEWEST_MEASURED) {
      return OptionalInt.empty();
    }
    boolean currentFits = staysOnTime(measured, slot(currentMinutes, buffer));
    return IntStream.iterate(
            STEP_MINUTES,
            minutes -> slot(minutes, buffer).compareTo(LONGEST_SLOT) <= 0,
            minutes -> minutes + STEP_MINUTES)
        .filter(minutes -> staysOnTime(measured, slot(minutes, buffer)))
        .limit(1)
        .filter(minutes -> !currentFits || minutes < currentMinutes)
        .findFirst();
  }

  private static Duration slot(int minutes, Duration buffer) {
    return Duration.ofMinutes(minutes).plus(buffer);
  }

  private static boolean staysOnTime(MeasuredDurations measured, Duration slotLength) {
    return FullScheduleReplay.meanWaitByPosition(measured, slotLength).stream()
        .allMatch(wait -> wait.compareTo(LONGEST_MEAN_WAIT) <= 0);
  }
}
