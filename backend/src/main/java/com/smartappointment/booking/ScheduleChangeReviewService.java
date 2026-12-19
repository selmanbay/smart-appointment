package com.smartappointment.booking;

import com.smartappointment.booking.dto.ScheduleChangeRequestResponse;
import com.smartappointment.common.web.BadRequestException;
import com.smartappointment.common.web.ForbiddenException;
import com.smartappointment.schedule.ScheduleChangeRequestService;
import com.smartappointment.schedule.ScheduleChangeStatus;
import com.smartappointment.schedule.dto.ScheduleChangeView;
import java.util.List;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * Contract operation decideScheduleChangeRequest (UC-10, UC-20). Approving cancels the appointments
 * outside the new shift and e-mails their customers; the cancellation deadline does not apply (SRS
 * 2.5).
 */
@Service
public class ScheduleChangeReviewService {

  private final StaffScheduleContextLoader contextLoader;
  private final ScheduleChangeRequestService scheduleChangeRequestService;
  private final ScheduleConflicts scheduleConflicts;
  private final BookingRecorder bookingRecorder;

  ScheduleChangeReviewService(
      StaffScheduleContextLoader contextLoader,
      ScheduleChangeRequestService scheduleChangeRequestService,
      ScheduleConflicts scheduleConflicts,
      BookingRecorder bookingRecorder) {
    this.contextLoader = contextLoader;
    this.scheduleChangeRequestService = scheduleChangeRequestService;
    this.scheduleConflicts = scheduleConflicts;
    this.bookingRecorder = bookingRecorder;
  }

  /** 400 for PENDING, 404 for a missing request, 403 unless owner, 409 when already decided. */
  @Transactional
  public ScheduleChangeRequestResponse decide(
      Long requestId, ScheduleChangeStatus decision, Long callerUserId) {
    if (decision == ScheduleChangeStatus.PENDING) {
      throw new BadRequestException("Decide APPROVED or REJECTED.");
    }
    ScheduleChangeView request = scheduleChangeRequestService.find(requestId);
    StaffScheduleContext context = contextLoader.load(request.staffId(), callerUserId);
    if (!context.isOwner()) {
      throw new ForbiddenException("Only the organization's owner can decide schedule changes.");
    }
    List<Appointment> conflicts =
        scheduleConflicts.lockAndFind(
            request.staffId(), context.zone(), ScheduleChangeResponses.newPeriods(request));
    ScheduleChangeView decided = scheduleChangeRequestService.decide(requestId, decision);
    if (decision == ScheduleChangeStatus.APPROVED) {
      conflicts.forEach(bookingRecorder::recordCancellation);
    }
    int remaining = decision == ScheduleChangeStatus.APPROVED ? 0 : conflicts.size();
    return ScheduleChangeResponses.toResponse(
        decided, context.staffName(), context.zone(), remaining);
  }
}
