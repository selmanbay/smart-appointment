package com.smartappointment.analytics;

import com.smartappointment.booking.dto.AppointmentRecord;
import java.time.Duration;
import java.util.List;
import java.util.Map;
import java.util.OptionalDouble;
import java.util.function.ToDoubleFunction;

/**
 * Compares the waits SRS Eq. 4 estimated with the waits measured (SRS 2.6) for the same
 * appointments: only those with both an estimate and a recorded service start count.
 */
final class EstimationAccuracy {

  private static final double SECONDS_PER_MINUTE = 60.0;

  private EstimationAccuracy() {}

  /** The mean estimated wait in minutes over the compared appointments; null when none. */
  static Double meanEstimatedWaitMinutes(
      List<AppointmentRecord> appointments, Map<Long, Duration> estimatedWaitById) {
    return meanMinutes(
        appointments,
        estimatedWaitById,
        appointment -> estimatedWaitById.get(appointment.appointmentId()).toSeconds());
  }

  /** The mean absolute difference between estimate and measurement in minutes; null when none. */
  static Double meanErrorMinutes(
      List<AppointmentRecord> appointments, Map<Long, Duration> estimatedWaitById) {
    return meanMinutes(
        appointments,
        estimatedWaitById,
        appointment ->
            Math.abs(
                estimatedWaitById.get(appointment.appointmentId()).toSeconds()
                    - WorkloadFigures.waitSeconds(appointment)));
  }

  private static Double meanMinutes(
      List<AppointmentRecord> appointments,
      Map<Long, Duration> estimatedWaitById,
      ToDoubleFunction<AppointmentRecord> seconds) {
    OptionalDouble mean =
        appointments.stream()
            .filter(appointment -> appointment.serviceStartAt() != null)
            .filter(appointment -> estimatedWaitById.containsKey(appointment.appointmentId()))
            .mapToDouble(seconds)
            .average();
    return mean.isPresent() ? mean.getAsDouble() / SECONDS_PER_MINUTE : null;
  }
}
