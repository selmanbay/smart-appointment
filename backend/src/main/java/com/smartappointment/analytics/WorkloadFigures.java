package com.smartappointment.analytics;

import com.smartappointment.analytics.dto.AnalyticsFigures;
import com.smartappointment.booking.AppointmentStatus;
import com.smartappointment.booking.dto.AppointmentRecord;
import com.smartappointment.estimation.Utilisation;
import com.smartappointment.feedback.dto.StaffAppointmentRating;
import java.time.Duration;
import java.time.Instant;
import java.util.List;
import java.util.Map;
import java.util.OptionalDouble;

/**
 * Calculates the figures of SRS 2.6 and Eq. 2 from stored appointments, ratings, estimated waits
 * and the available working time. No I/O, so every formula is tested on its own.
 */
final class WorkloadFigures {

  private static final double SECONDS_PER_MINUTE = 60.0;

  private WorkloadFigures() {}

  /**
   * {@code records.appointments()} are those that start in the period (a rescheduled appointment is
   * one row, so it is counted once); {@code availableTime} is zero when nobody works in the period.
   */
  static AnalyticsFigures calculate(PeriodRecords records, Duration availableTime) {
    List<AppointmentRecord> appointments = records.appointments();
    Map<Long, Duration> estimatedWaits = records.estimatedWaitByAppointmentId();
    int booked = appointments.size();
    int cancelled = count(appointments, AppointmentStatus.CANCELLED);
    int noShows = count(appointments, AppointmentStatus.NO_SHOW);
    return new AnalyticsFigures(
        booked,
        count(appointments, AppointmentStatus.COMPLETED),
        cancelled,
        noShows,
        rate(cancelled, booked),
        rate(noShows, booked - cancelled),
        meanWaitMinutes(appointments),
        occupancy(appointments, availableTime),
        QueueRates.arrivalsPerHour(appointments, availableTime),
        QueueRates.servicesPerHour(appointments),
        meanRating(records.ratings()),
        EstimationAccuracy.meanEstimatedWaitMinutes(appointments, estimatedWaits),
        EstimationAccuracy.meanErrorMinutes(appointments, estimatedWaits));
  }

  /**
   * SRS 2.6: {@code W_i = t_start - max(t_check-in, s_i)}, 0 when the service started early. Only
   * appointments whose service start was recorded count; null when there are none.
   */
  static Double meanWaitMinutes(List<AppointmentRecord> appointments) {
    OptionalDouble mean =
        appointments.stream()
            .filter(appointment -> appointment.serviceStartAt() != null)
            .mapToLong(WorkloadFigures::waitSeconds)
            .average();
    return mean.isPresent() ? mean.getAsDouble() / SECONDS_PER_MINUTE : null;
  }

  /**
   * SRS Eq. 2 over every appointment that was not cancelled, capped at 1 (the contract's maximum);
   * null when the staff member has no working time in the period.
   */
  static Double occupancy(List<AppointmentRecord> appointments, Duration availableTime) {
    if (availableTime.isZero()) {
      return null;
    }
    List<Duration> bookedDurations =
        appointments.stream()
            .filter(appointment -> AppointmentStatus.NOT_CANCELLED.contains(appointment.status()))
            .map(appointment -> Duration.between(appointment.start(), appointment.end()))
            .toList();
    return Math.min(1.0, Utilisation.share(bookedDurations, availableTime));
  }

  private static Double meanRating(List<StaffAppointmentRating> ratings) {
    OptionalDouble mean = ratings.stream().mapToInt(StaffAppointmentRating::rating).average();
    return mean.isPresent() ? mean.getAsDouble() : null;
  }

  /** The measured wait of one appointment whose service start was recorded (SRS 2.6). */
  static long waitSeconds(AppointmentRecord appointment) {
    Instant checkedIn = appointment.checkedInAt();
    Instant ready =
        checkedIn != null && checkedIn.isAfter(appointment.start())
            ? checkedIn
            : appointment.start();
    return Math.max(0, Duration.between(ready, appointment.serviceStartAt()).toSeconds());
  }

  private static int count(List<AppointmentRecord> appointments, AppointmentStatus status) {
    return (int)
        appointments.stream().filter(appointment -> appointment.status() == status).count();
  }

  /** A share between 0 and 1; 0 when there is nothing to divide by. */
  private static double rate(int part, int whole) {
    return whole == 0 ? 0.0 : (double) part / whole;
  }
}
