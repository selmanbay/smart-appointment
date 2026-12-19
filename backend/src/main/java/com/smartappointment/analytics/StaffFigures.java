package com.smartappointment.analytics;

import com.smartappointment.analytics.dto.StaffAnalytics;
import com.smartappointment.catalog.dto.StaffMemberSummary;
import java.time.Duration;
import java.util.List;
import java.util.Map;

/** Splits a period's records by staff member and calculates each one's figures. */
final class StaffFigures {

  private StaffFigures() {}

  /** One entry per staff member, in the order given; a member without appointments gets zeros. */
  static List<StaffAnalytics> calculate(
      List<StaffMemberSummary> staff, PeriodRecords records, Map<Long, Duration> availableByStaff) {
    return staff.stream()
        .map(member ->
            StaffAnalytics.from(
                member.staffId(),
                member.fullName(),
                WorkloadFigures.calculate(
                    records.forStaff(member.staffId()),
                    availableByStaff.getOrDefault(member.staffId(), Duration.ZERO))))
        .toList();
  }
}
