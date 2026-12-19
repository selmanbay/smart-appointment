package com.smartappointment.analytics;

import static java.util.stream.Collectors.groupingBy;
import static java.util.stream.Collectors.mapping;
import static java.util.stream.Collectors.toList;

import com.smartappointment.analytics.dto.StaffAnalytics;
import com.smartappointment.booking.dto.AppointmentRecord;
import com.smartappointment.catalog.dto.StaffMemberSummary;
import com.smartappointment.feedback.dto.StaffAppointmentRating;
import java.time.Duration;
import java.util.List;
import java.util.Map;

/** Splits a period's appointments and ratings by staff member and calculates each one's figures. */
final class StaffFigures {

  private StaffFigures() {}

  /** One entry per staff member, in the order given; a member without appointments gets zeros. */
  static List<StaffAnalytics> calculate(
      List<StaffMemberSummary> staff,
      List<AppointmentRecord> appointments,
      List<StaffAppointmentRating> ratings,
      Map<Long, Duration> availableByStaff) {
    Map<Long, List<AppointmentRecord>> appointmentsByStaff =
        appointments.stream().collect(groupingBy(AppointmentRecord::staffId));
    Map<Long, List<Short>> ratingsByStaff =
        ratings.stream()
            .collect(
                groupingBy(
                    StaffAppointmentRating::staffId,
                    mapping(StaffAppointmentRating::rating, toList())));
    return staff.stream()
        .map(member ->
            StaffAnalytics.from(
                member.staffId(),
                member.fullName(),
                WorkloadFigures.calculate(
                    appointmentsByStaff.getOrDefault(member.staffId(), List.of()),
                    ratingsByStaff.getOrDefault(member.staffId(), List.of()),
                    availableByStaff.getOrDefault(member.staffId(), Duration.ZERO))))
        .toList();
  }
}
