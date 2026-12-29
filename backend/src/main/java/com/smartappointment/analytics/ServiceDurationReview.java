package com.smartappointment.analytics;

import com.smartappointment.analytics.dto.DurationOption;
import com.smartappointment.analytics.dto.DurationSuggestion;
import com.smartappointment.catalog.dto.ServiceResponse;
import com.smartappointment.estimation.FullScheduleReplay;
import com.smartappointment.estimation.MeasuredDurations;
import com.smartappointment.estimation.SuggestedDuration;
import java.time.Duration;
import java.util.List;
import java.util.Optional;

/** Compares one service's booked duration with the measured ones (ADR-0022). */
final class ServiceDurationReview {

  /** Long enough for a few hundred appointments, short enough to follow a change. */
  static final Duration LOOK_BACK = Duration.ofDays(90);

  private static final double SECONDS_PER_MINUTE = 60.0;

  private ServiceDurationReview() {}

  /** Empty when the booked duration fits, or when too few appointments were measured. */
  static Optional<DurationSuggestion> review(ServiceResponse service, List<Duration> recorded) {
    MeasuredDurations measured = MeasuredDurations.withoutMistakes(recorded);
    int currentMinutes = service.expectedDurationMinutes();
    Duration buffer = Duration.ofMinutes(service.bufferMinutes());
    return SuggestedDuration.minutes(measured, currentMinutes, buffer).stream()
        .mapToObj(suggestedMinutes ->
            new DurationSuggestion(
                service.serviceId(),
                service.name(),
                measured.count(),
                Math.toIntExact(LOOK_BACK.toDays()),
                toMinutes(measured.median()),
                Math.toIntExact(FullScheduleReplay.RUN_LENGTH.toMinutes()),
                toOption(measured, currentMinutes, buffer),
                toOption(measured, suggestedMinutes, buffer)))
        .findFirst();
  }

  private static DurationOption toOption(MeasuredDurations measured, int minutes, Duration buffer) {
    List<Duration> waits =
        FullScheduleReplay.meanWaitByPosition(measured, Duration.ofMinutes(minutes).plus(buffer));
    return new DurationOption(
        minutes, waits.stream().map(ServiceDurationReview::toMinutes).toList());
  }

  private static double toMinutes(Duration duration) {
    return duration.toSeconds() / SECONDS_PER_MINUTE;
  }
}
