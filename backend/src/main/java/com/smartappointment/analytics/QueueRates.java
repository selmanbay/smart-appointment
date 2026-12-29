package com.smartappointment.analytics;

import com.smartappointment.booking.AppointmentStatus;
import com.smartappointment.booking.dto.AppointmentRecord;
import java.time.Duration;
import java.util.List;
import java.util.OptionalDouble;

/** The arrival rate lambda and the service rate mu of a period (SRS 2.6, ADR-0023). */
final class QueueRates {

  private static final double SECONDS_PER_HOUR = 3600.0;

  private QueueRates() {}

  /**
   * Lambda: the customers who came, or are still expected, per hour of working time. Null when
   * nobody works in the period.
   */
  static Double arrivalsPerHour(List<AppointmentRecord> appointments, Duration availableTime) {
    if (availableTime.isZero()) {
      return null;
    }
    long arrivals =
        appointments.stream()
            .filter(appointment -> AppointmentStatus.NOT_CANCELLED.contains(appointment.status()))
            .filter(appointment -> appointment.status() != AppointmentStatus.NO_SHOW)
            .count();
    return arrivals * SECONDS_PER_HOUR / availableTime.toSeconds();
  }

  /**
   * Mu: one hour divided by the mean time from service start to completion, so waiting is not part
   * of it. Null when no service was measured.
   */
  static Double servicesPerHour(List<AppointmentRecord> appointments) {
    OptionalDouble meanSeconds =
        appointments.stream()
            .filter(appointment -> appointment.status() == AppointmentStatus.COMPLETED)
            .filter(appointment -> appointment.serviceStartAt() != null)
            .filter(appointment -> appointment.serviceEndAt() != null)
            .mapToLong(appointment ->
                Duration.between(appointment.serviceStartAt(), appointment.serviceEndAt())
                    .toSeconds())
            .average();
    double seconds = meanSeconds.orElse(0);
    return seconds == 0 ? null : SECONDS_PER_HOUR / seconds;
  }
}
