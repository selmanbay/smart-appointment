package com.smartappointment.analytics.dto;

import java.util.List;

/**
 * A service duration and the mean wait at each place of a fully booked run of slots (contract:
 * DurationOption). The list is as long as the number of appointments that fit in the run.
 */
public record DurationOption(int durationMinutes, List<Double> meanWaitMinutesByPosition) {

  /** Not a getter, so that it stays out of the JSON. */
  public double longestMeanWaitMinutes() {
    return meanWaitMinutesByPosition.stream().mapToDouble(Double::doubleValue).max().orElse(0);
  }
}
