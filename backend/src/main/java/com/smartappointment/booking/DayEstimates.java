package com.smartappointment.booking;

import com.smartappointment.estimation.DayWaits;
import java.time.Duration;
import java.time.Instant;

/**
 * The estimated waits of one staff member's day (SRS Eq. 4) as customers see them: whole minutes,
 * or null while the booked service has too few completed appointments (ADR-0023). Computed on
 * request, never stored (AGENT_RULES section 8).
 */
record DayEstimates(DayWaits waits, boolean isEstimateReady) {

  private static final int HALF_A_MINUTE = 30;

  /** A new appointment in the slot that starts at {@code start}. */
  Long minutesAt(Instant start) {
    return isEstimateReady ? toMinutes(waits.waitAt(start)) : null;
  }

  /** The appointment at this position of the day's queue. */
  Long minutesOf(int position) {
    return isEstimateReady ? toMinutes(waits.waitOf(position)) : null;
  }

  private static Long toMinutes(Duration wait) {
    return wait.plusSeconds(HALF_A_MINUTE).toMinutes();
  }
}
