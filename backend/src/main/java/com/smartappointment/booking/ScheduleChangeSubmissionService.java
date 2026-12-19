package com.smartappointment.booking;

import com.smartappointment.booking.dto.ScheduleChangeRequestResponse;
import com.smartappointment.common.web.ForbiddenException;
import com.smartappointment.schedule.ScheduleChangeRequestService;
import com.smartappointment.schedule.dto.ScheduleChangeRequestInput;
import com.smartappointment.schedule.dto.ScheduleChangeView;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/** Contract operation createScheduleChangeRequest (UC-9): a staff member asks the owner. */
@Service
public class ScheduleChangeSubmissionService {

  private final StaffScheduleContextLoader contextLoader;
  private final ScheduleChangeRequestService scheduleChangeRequestService;
  private final ScheduleConflicts scheduleConflicts;

  ScheduleChangeSubmissionService(
      StaffScheduleContextLoader contextLoader,
      ScheduleChangeRequestService scheduleChangeRequestService,
      ScheduleConflicts scheduleConflicts) {
    this.contextLoader = contextLoader;
    this.scheduleChangeRequestService = scheduleChangeRequestService;
    this.scheduleConflicts = scheduleConflicts;
  }

  /** 404 for a missing staff member, 403 unless the caller is that staff member. */
  @Transactional
  public ScheduleChangeRequestResponse submit(
      Long staffId, ScheduleChangeRequestInput input, Long callerUserId) {
    StaffScheduleContext context = contextLoader.load(staffId, callerUserId);
    if (!context.isStaffMember()) {
      throw new ForbiddenException("Only the staff member can ask to change their own hours.");
    }
    ScheduleChangeView view = scheduleChangeRequestService.create(staffId, input);
    int conflictCount =
        scheduleConflicts.count(staffId, context.zone(), ScheduleChangeResponses.newPeriods(view));
    return ScheduleChangeResponses.toResponse(
        view, context.staffName(), context.zone(), conflictCount);
  }
}
