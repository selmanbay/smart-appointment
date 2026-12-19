package com.smartappointment.analytics;

import com.smartappointment.analytics.dto.AnalyticsResponse;
import com.smartappointment.booking.AppointmentRecordService;
import com.smartappointment.booking.dto.AppointmentRecord;
import com.smartappointment.catalog.StaffLookupService;
import com.smartappointment.catalog.dto.StaffMemberSummary;
import com.smartappointment.feedback.FeedbackService;
import com.smartappointment.feedback.dto.StaffAppointmentRating;
import java.time.Duration;
import java.util.List;
import java.util.Map;
import org.springframework.stereotype.Component;

/**
 * Reads a period's appointments, ratings and staff through the other features' services and turns
 * them into the organization's figures, in total and per staff member.
 */
@Component
class OrganizationWorkload {

  private final AppointmentRecordService appointmentRecordService;
  private final FeedbackService feedbackService;
  private final StaffLookupService staffLookupService;
  private final AvailableTime availableTime;

  OrganizationWorkload(
      AppointmentRecordService appointmentRecordService,
      FeedbackService feedbackService,
      StaffLookupService staffLookupService,
      AvailableTime availableTime) {
    this.appointmentRecordService = appointmentRecordService;
    this.feedbackService = feedbackService;
    this.staffLookupService = staffLookupService;
    this.availableTime = availableTime;
  }

  /** Every staff member of the organization is listed, active or not, in staff id order. */
  AnalyticsResponse figures(Long organizationId, ReportingPeriod period) {
    List<AppointmentRecord> appointments =
        appointmentRecordService.findStartingBetween(
            organizationId, period.start(), period.until());
    List<StaffAppointmentRating> ratings =
        feedbackService.findRatingsStartingBetween(organizationId, period.start(), period.until());
    List<StaffMemberSummary> staff = staffLookupService.findOrganizationMembers(organizationId);
    Map<Long, Duration> availableByStaff = availableTime.byStaff(staff, period);
    Duration totalAvailable =
        availableByStaff.values().stream().reduce(Duration.ZERO, Duration::plus);
    List<Short> allRatings = ratings.stream().map(StaffAppointmentRating::rating).toList();
    return new AnalyticsResponse(
        period.from(),
        period.to(),
        WorkloadFigures.calculate(appointments, allRatings, totalAvailable),
        StaffFigures.calculate(staff, appointments, ratings, availableByStaff));
  }
}
