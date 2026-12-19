package com.smartappointment.analytics;

import com.smartappointment.booking.AppointmentRecordService;
import com.smartappointment.booking.dto.AppointmentRecord;
import com.smartappointment.catalog.dto.StaffMemberSummary;
import com.smartappointment.feedback.FeedbackService;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;
import org.springframework.stereotype.Component;

/** Reads a period's appointments and ratings through the other features' services. */
@Component
class PeriodRecordsLoader {

  private final AppointmentRecordService appointmentRecordService;
  private final FeedbackService feedbackService;
  private final EstimatedWaits estimatedWaits;

  PeriodRecordsLoader(
      AppointmentRecordService appointmentRecordService,
      FeedbackService feedbackService,
      EstimatedWaits estimatedWaits) {
    this.appointmentRecordService = appointmentRecordService;
    this.feedbackService = feedbackService;
    this.estimatedWaits = estimatedWaits;
  }

  PeriodRecords load(Long organizationId, ReportingPeriod period, List<StaffMemberSummary> staff) {
    List<AppointmentRecord> appointments =
        appointmentRecordService.findStartingBetween(
            organizationId, period.start(), period.until());
    Map<Long, Integer> capacityByStaff =
        staff.stream()
            .collect(Collectors.toMap(StaffMemberSummary::staffId, StaffMemberSummary::capacity));
    return new PeriodRecords(
        appointments,
        feedbackService.findRatingsStartingBetween(organizationId, period.start(), period.until()),
        estimatedWaits.byAppointment(appointments, capacityByStaff, period.zone()));
  }
}
