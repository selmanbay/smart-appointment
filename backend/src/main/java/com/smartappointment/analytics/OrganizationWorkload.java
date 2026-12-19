package com.smartappointment.analytics;

import com.smartappointment.analytics.dto.AnalyticsResponse;
import com.smartappointment.catalog.StaffLookupService;
import com.smartappointment.catalog.dto.StaffMemberSummary;
import java.time.Duration;
import java.util.List;
import java.util.Map;
import org.springframework.stereotype.Component;

/**
 * Turns a period's records and the staff's working time into the organization's figures, in total
 * and per staff member.
 */
@Component
class OrganizationWorkload {

  private final PeriodRecordsLoader periodRecordsLoader;
  private final StaffLookupService staffLookupService;
  private final AvailableTime availableTime;

  OrganizationWorkload(
      PeriodRecordsLoader periodRecordsLoader,
      StaffLookupService staffLookupService,
      AvailableTime availableTime) {
    this.periodRecordsLoader = periodRecordsLoader;
    this.staffLookupService = staffLookupService;
    this.availableTime = availableTime;
  }

  /** Every staff member of the organization is listed, active or not, in staff id order. */
  AnalyticsResponse figures(Long organizationId, ReportingPeriod period) {
    List<StaffMemberSummary> staff = staffLookupService.findOrganizationMembers(organizationId);
    PeriodRecords records = periodRecordsLoader.load(organizationId, period, staff);
    Map<Long, Duration> availableByStaff = availableTime.byStaff(staff, period);
    Duration totalAvailable =
        availableByStaff.values().stream().reduce(Duration.ZERO, Duration::plus);
    return new AnalyticsResponse(
        period.from(),
        period.to(),
        WorkloadFigures.calculate(records, totalAvailable),
        StaffFigures.calculate(staff, records, availableByStaff));
  }
}
