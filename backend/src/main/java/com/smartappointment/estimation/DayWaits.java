package com.smartappointment.estimation;

import java.time.Duration;
import java.time.Instant;
import java.util.List;

/** The mean waits on one staff member's day (SRS Eq. 4, F9, ADR-0023). */
public interface DayWaits {

  /** The mean wait of the appointment at this position of the queue. */
  Duration waitOf(int position);

  /**
   * The mean wait of one more appointment at {@code start}. Those already booked for the same time
   * are served first.
   */
  Duration waitAt(Instant start);

  /**
   * {@code firstPossibleStart} is {@code F_0}: now, or the opening time of a later day. A staff
   * member who serves several customers at once is estimated from mean durations only.
   */
  static DayWaits forQueue(
      List<QueuedAppointment> inStartOrder, int capacity, Instant firstPossibleStart) {
    return capacity == 1
        ? new SingleServerWaits(inStartOrder, firstPossibleStart)
        : new ParallelServerWaits(inStartOrder, capacity, firstPossibleStart);
  }

  /** How many of the appointments start no later than {@code start}. */
  static int countUntil(List<QueuedAppointment> inStartOrder, Instant start) {
    return (int)
        inStartOrder.stream()
            .filter(appointment -> !appointment.scheduledStart().isAfter(start))
            .count();
  }
}
