package com.smartappointment.estimation;

import java.time.Duration;
import java.util.List;

/** How long a service really took, one value per completed appointment, in the given order. */
public record MeasuredDurations(List<Duration> values) {

  private static final int SHORTEST_SHARE_OF_MEDIAN = 10;
  private static final int LONGEST_TIMES_MEDIAN = 3;

  public MeasuredDurations {
    values = List.copyOf(values);
  }

  /**
   * Leaves out recording mistakes: an appointment closed right after it was started, or one that
   * staff forgot to close. The limits follow the median, which a few mistakes do not move.
   */
  public static MeasuredDurations withoutMistakes(List<Duration> recorded) {
    if (recorded.isEmpty()) {
      return new MeasuredDurations(recorded);
    }
    Duration median = median(recorded);
    Duration shortest = median.dividedBy(SHORTEST_SHARE_OF_MEDIAN);
    Duration longest = median.multipliedBy(LONGEST_TIMES_MEDIAN);
    return new MeasuredDurations(
        recorded.stream()
            .filter(duration -> duration.compareTo(shortest) >= 0)
            .filter(duration -> duration.compareTo(longest) <= 0)
            .toList());
  }

  public int count() {
    return values.size();
  }

  public Duration median() {
    return median(values);
  }

  private static Duration median(List<Duration> durations) {
    List<Duration> sorted = durations.stream().sorted().toList();
    int middle = sorted.size() / 2;
    return sorted.size() % 2 == 1
        ? sorted.get(middle)
        : sorted.get(middle - 1).plus(sorted.get(middle)).dividedBy(2);
  }
}
