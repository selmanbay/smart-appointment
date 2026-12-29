package com.smartappointment.estimation;

import java.time.Duration;
import java.time.Instant;

/**
 * One appointment of a staff member's day, as input to {@link DayWaits}. {@code showProbability} is
 * 1 once the customer has arrived; {@code timeInService} is zero until the service starts.
 */
public record QueuedAppointment(
    Instant scheduledStart,
    LearnedService service,
    double showProbability,
    Duration timeInService) {

  /** Nobody has arrived yet: the customer comes as often as the service's customers usually do. */
  public static QueuedAppointment expected(Instant scheduledStart, LearnedService service) {
    return new QueuedAppointment(scheduledStart, service, 1 - service.noShowRate(), Duration.ZERO);
  }

  public static QueuedAppointment arrived(Instant scheduledStart, LearnedService service) {
    return inService(scheduledStart, service, Duration.ZERO);
  }

  public static QueuedAppointment inService(
      Instant scheduledStart, LearnedService service, Duration timeInService) {
    return new QueuedAppointment(scheduledStart, service, 1, timeInService);
  }
}
