package com.smartappointment.schedule;

import com.smartappointment.common.web.BusinessRuleException;
import com.smartappointment.common.web.ResourceNotFoundException;
import com.smartappointment.schedule.dto.ScheduleChangeRequestInput;
import com.smartappointment.schedule.dto.ScheduleChangeView;
import java.time.Clock;
import java.time.DayOfWeek;
import java.time.LocalTime;
import java.util.Collection;
import java.util.List;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;

/**
 * Stores schedule change requests and their decisions (UC-9, UC-10). Who may ask and decide, and
 * which appointments are cancelled on approval, is decided in the booking feature (ADR-0020).
 */
@Service
public class ScheduleChangeRequestService {

  private final ScheduleChangeRequestRepository scheduleChangeRequestRepository;
  private final WorkingHoursUpdateService workingHoursUpdateService;
  private final Clock clock;

  ScheduleChangeRequestService(
      ScheduleChangeRequestRepository scheduleChangeRequestRepository,
      WorkingHoursUpdateService workingHoursUpdateService,
      Clock clock) {
    this.scheduleChangeRequestRepository = scheduleChangeRequestRepository;
    this.workingHoursUpdateService = workingHoursUpdateService;
    this.clock = clock;
  }

  /** A PENDING request; 400 when the new start is not before the new end. */
  @Transactional
  public ScheduleChangeView create(Long staffId, ScheduleChangeRequestInput input) {
    LocalTime start = LocalTime.parse(input.newStartTime());
    LocalTime end = LocalTime.parse(input.newEndTime());
    WorkingHoursRules.checkShift(start, end);
    ScheduleChangeRequest request =
        new ScheduleChangeRequest(staffId, input.dayOfWeek().shortValue(), start, end);
    return toView(scheduleChangeRequestRepository.saveAndFlush(request));
  }

  /** The staff members' requests, newest first; {@code status} null lists all of them. */
  @Transactional(readOnly = true)
  public List<ScheduleChangeView> findByStaff(
      Collection<Long> staffIds, ScheduleChangeStatus status) {
    return scheduleChangeRequestRepository
        .findByStaffIdInOrderByRequestedAtDescRequestIdDesc(staffIds)
        .stream()
        .filter(request -> status == null || request.getStatus() == status)
        .map(ScheduleChangeRequestService::toView)
        .toList();
  }

  @Transactional(readOnly = true)
  public ScheduleChangeView find(Long requestId) {
    return scheduleChangeRequestRepository
        .findById(requestId)
        .map(ScheduleChangeRequestService::toView)
        .orElseThrow(() -> new ResourceNotFoundException("Schedule change request", requestId));
  }

  /**
   * Locks the request, then records the decision; approval applies the new shift. 409 when the
   * request was already decided. Joins the caller's transaction, which cancels the appointments.
   */
  @Transactional(propagation = Propagation.MANDATORY)
  public ScheduleChangeView decide(Long requestId, ScheduleChangeStatus decision) {
    ScheduleChangeRequest request =
        scheduleChangeRequestRepository
            .findLockedById(requestId)
            .orElseThrow(() -> new ResourceNotFoundException("Schedule change request", requestId));
    if (request.getStatus() != ScheduleChangeStatus.PENDING) {
      throw new BusinessRuleException("This request has already been decided.");
    }
    request.setStatus(decision);
    request.setDecidedAt(clock.instant());
    if (decision == ScheduleChangeStatus.APPROVED) {
      workingHoursUpdateService.applyShift(
          request.getStaffId(),
          DayOfWeek.of(request.getDayOfWeek()),
          request.getNewStartTime(),
          request.getNewEndTime());
    }
    return toView(request);
  }

  private static ScheduleChangeView toView(ScheduleChangeRequest request) {
    return new ScheduleChangeView(
        request.getRequestId(),
        request.getStaffId(),
        DayOfWeek.of(request.getDayOfWeek()),
        request.getNewStartTime(),
        request.getNewEndTime(),
        request.getRequestedAt(),
        request.getStatus(),
        request.getDecidedAt());
  }
}
