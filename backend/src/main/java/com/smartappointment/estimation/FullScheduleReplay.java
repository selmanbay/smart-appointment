package com.smartappointment.estimation;

import java.time.Duration;
import java.time.Instant;
import java.util.List;
import java.util.stream.IntStream;

/** What measured service times do to a fully booked run of slots (SRS Eq. 4, ADR-0022). */
public final class FullScheduleReplay {

  /** About half a working day: staff catch up in the break after it. */
  public static final Duration RUN_LENGTH = Duration.ofHours(3);

  private static final Instant OPENING = Instant.EPOCH;

  private FullScheduleReplay() {}

  /**
   * The mean wait at each place of the run, the first appointment first; as many places as whole
   * slots fit in {@link #RUN_LENGTH}. One run starts at every measured duration and continues with
   * the ones after it, back to the start of the list after its end, so each duration counts once at
   * each place.
   */
  public static List<Duration> meanWaitByPosition(MeasuredDurations measured, Duration slotLength) {
    int appointments = Math.toIntExact(RUN_LENGTH.dividedBy(slotLength));
    long[] waitSeconds = new long[appointments];
    for (int first = 0; first < measured.count(); first++) {
      List<WaitingTimeEstimate> run =
          WaitingTimeEstimator.estimate(run(measured, first, appointments, slotLength), 1, OPENING);
      for (int position = 0; position < appointments; position++) {
        waitSeconds[position] += run.get(position).waitingTime().toSeconds();
      }
    }
    return IntStream.range(0, appointments)
        .mapToObj(position -> Duration.ofSeconds(waitSeconds[position] / measured.count()))
        .toList();
  }

  private static List<ScheduledService> run(
      MeasuredDurations measured, int first, int appointments, Duration slotLength) {
    return IntStream.range(0, appointments)
        .mapToObj(position ->
            new ScheduledService(
                OPENING.plus(slotLength.multipliedBy(position)),
                measured.values().get((first + position) % measured.count())))
        .toList();
  }
}
