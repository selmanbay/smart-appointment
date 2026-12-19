package com.smartappointment.analytics;

import com.smartappointment.booking.dto.AppointmentRecord;
import com.smartappointment.feedback.dto.StaffAppointmentRating;
import java.time.Duration;
import java.util.List;
import java.util.Map;
import java.util.Objects;

/**
 * What a period's figures are calculated from: its appointments, their ratings and, by appointment
 * id, the wait SRS Eq. 4 would have estimated for them at the start of their day.
 */
record PeriodRecords(
    List<AppointmentRecord> appointments,
    List<StaffAppointmentRating> ratings,
    Map<Long, Duration> estimatedWaitByAppointmentId) {

  /** The same period narrowed to one staff member. */
  PeriodRecords forStaff(Long staffId) {
    return new PeriodRecords(
        appointments.stream()
            .filter(appointment -> Objects.equals(appointment.staffId(), staffId))
            .toList(),
        ratings.stream().filter(rating -> Objects.equals(rating.staffId(), staffId)).toList(),
        estimatedWaitByAppointmentId);
  }
}
