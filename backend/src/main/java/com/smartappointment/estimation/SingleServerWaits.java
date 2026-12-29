package com.smartappointment.estimation;

import java.time.Duration;
import java.time.Instant;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

/**
 * SRS Eq. 4 with the whole distribution of the service time instead of its mean: {@code F_k =
 * max(F_(k-1), s_k) + X_k} if customer k comes, {@code F_k = F_(k-1)} if not, and the mean wait
 * {@code W_k = E[max(0, F_(k-1) - s_k)]} (Lindley's recursion with scheduled arrivals). A service
 * that has started counts with the time it still needs.
 */
final class SingleServerWaits implements DayWaits {

  private static final double SECONDS_PER_MINUTE = 60.0;

  private final List<QueuedAppointment> queue;
  private final Instant firstPossibleStart;

  /** At index k, when the first k customers are done, in minutes after the first possible start. */
  private final List<MinuteDistribution> finishTimes = new ArrayList<>();

  SingleServerWaits(List<QueuedAppointment> inStartOrder, Instant firstPossibleStart) {
    this.queue = List.copyOf(inStartOrder);
    this.firstPossibleStart = firstPossibleStart;
    Map<LearnedService, MinuteDistribution> durations = new HashMap<>();
    finishTimes.add(MinuteDistribution.zero());
    for (QueuedAppointment appointment : queue) {
      MinuteDistribution duration =
          durations
              .computeIfAbsent(appointment.service(), SingleServerWaits::durationOf)
              .remainingAfter(wholeMinutes(appointment.timeInService()));
      finishTimes.add(finishAfter(finishTimes.getLast(), appointment, duration));
    }
  }

  @Override
  public Duration waitOf(int position) {
    return meanWait(finishTimes.get(position), queue.get(position).scheduledStart());
  }

  @Override
  public Duration waitAt(Instant start) {
    return meanWait(finishTimes.get(DayWaits.countUntil(queue, start)), start);
  }

  private MinuteDistribution finishAfter(
      MinuteDistribution previousFinish,
      QueuedAppointment appointment,
      MinuteDistribution duration) {
    return previousFinish
        .notBefore(minuteOf(appointment.scheduledStart()))
        .plus(duration)
        .mixedWith(previousFinish, appointment.showProbability());
  }

  private Duration meanWait(MinuteDistribution previousFinish, Instant start) {
    double minutes = previousFinish.meanTimeAfter(minuteOf(start));
    return Duration.ofSeconds(Math.round(minutes * SECONDS_PER_MINUTE));
  }

  private int minuteOf(Instant start) {
    return wholeMinutes(Duration.between(firstPossibleStart, start));
  }

  private static int wholeMinutes(Duration duration) {
    return Math.toIntExact(Math.round(duration.toSeconds() / SECONDS_PER_MINUTE));
  }

  private static MinuteDistribution durationOf(LearnedService service) {
    return MinuteDistribution.ofService(service.durationDistribution(), service.meanMinutes());
  }
}
