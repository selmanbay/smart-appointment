package com.smartappointment.estimation;

import java.time.Duration;
import java.time.Instant;
import java.util.ArrayList;
import java.util.List;

/**
 * SRS Eq. 4 with mean durations, for a staff member who serves several customers at once. Following
 * the distribution would need the joint finish times of all parallel customers.
 */
final class ParallelServerWaits implements DayWaits {

  private final List<QueuedAppointment> queue;
  private final int capacity;
  private final Instant firstPossibleStart;

  ParallelServerWaits(
      List<QueuedAppointment> inStartOrder, int capacity, Instant firstPossibleStart) {
    this.queue = List.copyOf(inStartOrder);
    this.capacity = capacity;
    this.firstPossibleStart = firstPossibleStart;
  }

  @Override
  public Duration waitOf(int position) {
    return waitOfLast(scheduled(position + 1));
  }

  @Override
  public Duration waitAt(Instant start) {
    List<ScheduledService> services = scheduled(DayWaits.countUntil(queue, start));
    services.add(new ScheduledService(start, Duration.ZERO));
    return waitOfLast(services);
  }

  private List<ScheduledService> scheduled(int count) {
    List<ScheduledService> services = new ArrayList<>();
    for (QueuedAppointment appointment : queue.subList(0, count)) {
      services.add(new ScheduledService(appointment.scheduledStart(), meanRemaining(appointment)));
    }
    return services;
  }

  private static Duration meanRemaining(QueuedAppointment appointment) {
    Duration remaining = appointment.service().meanDuration().minus(appointment.timeInService());
    return remaining.isNegative() ? Duration.ZERO : remaining;
  }

  private Duration waitOfLast(List<ScheduledService> services) {
    return WaitingTimeEstimator.estimate(services, capacity, firstPossibleStart)
        .getLast()
        .waitingTime();
  }
}
