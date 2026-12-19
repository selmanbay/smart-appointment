package com.smartappointment.booking;

import com.smartappointment.booking.dto.ScheduleChangeRequestResponse;
import com.smartappointment.common.web.ForbiddenException;
import com.smartappointment.schedule.ScheduleChangeRequestService;
import com.smartappointment.schedule.ScheduleChangeStatus;
import java.time.ZoneId;
import java.util.List;
import java.util.Map;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * Contract operation listScheduleChangeRequests (UC-10), with the number of appointments each
 * request would cancel if approved now (computed on request, not stored).
 */
@Service
public class ScheduleChangeListService {

  private final StaffScheduleContextLoader contextLoader;
  private final ScheduleChangeRequestService scheduleChangeRequestService;
  private final ScheduleConflicts scheduleConflicts;

  ScheduleChangeListService(
      StaffScheduleContextLoader contextLoader,
      ScheduleChangeRequestService scheduleChangeRequestService,
      ScheduleConflicts scheduleConflicts) {
    this.contextLoader = contextLoader;
    this.scheduleChangeRequestService = scheduleChangeRequestService;
    this.scheduleConflicts = scheduleConflicts;
  }

  /** Newest first; {@code status} null lists all. 403 unless the caller owns the organization. */
  @Transactional(readOnly = true)
  public List<ScheduleChangeRequestResponse> list(
      Long organizationId, ScheduleChangeStatus status, Long callerUserId) {
    if (!AccessRules.isOrganizationOwner(contextLoader.viewer(callerUserId), organizationId)) {
      throw new ForbiddenException("Only the organization's owner can review schedule changes.");
    }
    ZoneId zone = contextLoader.zone(organizationId);
    Map<Long, String> staffNames = contextLoader.staffNames(organizationId);
    return scheduleChangeRequestService.findByStaff(staffNames.keySet(), status).stream()
        .map(view ->
            ScheduleChangeResponses.toResponse(
                view,
                staffNames.get(view.staffId()),
                zone,
                scheduleConflicts.count(
                    view.staffId(), zone, ScheduleChangeResponses.newPeriods(view))))
        .toList();
  }
}
