package com.smartappointment.booking;

import com.smartappointment.booking.dto.ScheduleChangeRequestResponse;
import com.smartappointment.schedule.ScheduleChangeStatus;
import java.security.Principal;
import java.util.List;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

/** Contract operation listScheduleChangeRequests. The principal is the user id. */
@RestController
public class ScheduleChangeListController {

  private final ScheduleChangeListService scheduleChangeListService;

  public ScheduleChangeListController(ScheduleChangeListService scheduleChangeListService) {
    this.scheduleChangeListService = scheduleChangeListService;
  }

  @GetMapping("/api/v1/organizations/{organizationId}/schedule-change-requests")
  public List<ScheduleChangeRequestResponse> listScheduleChangeRequests(
      @PathVariable Long organizationId,
      @RequestParam(required = false) ScheduleChangeStatus status,
      Principal principal) {
    return scheduleChangeListService.list(
        organizationId, status, Long.valueOf(principal.getName()));
  }
}
