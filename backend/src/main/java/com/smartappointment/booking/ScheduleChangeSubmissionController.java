package com.smartappointment.booking;

import com.smartappointment.booking.dto.ScheduleChangeRequestResponse;
import com.smartappointment.schedule.dto.ScheduleChangeRequestInput;
import jakarta.validation.Valid;
import java.security.Principal;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RestController;

/** Contract operation createScheduleChangeRequest. The principal is the user id. */
@RestController
public class ScheduleChangeSubmissionController {

  private static final int CREATED = 201;

  private final ScheduleChangeSubmissionService scheduleChangeSubmissionService;

  public ScheduleChangeSubmissionController(
      ScheduleChangeSubmissionService scheduleChangeSubmissionService) {
    this.scheduleChangeSubmissionService = scheduleChangeSubmissionService;
  }

  @PostMapping("/api/v1/staff/{staffId}/schedule-change-requests")
  public ResponseEntity<ScheduleChangeRequestResponse> createScheduleChangeRequest(
      @PathVariable Long staffId,
      @Valid @RequestBody ScheduleChangeRequestInput request,
      Principal principal) {
    return ResponseEntity.status(CREATED)
        .body(
            scheduleChangeSubmissionService.submit(
                staffId, request, Long.valueOf(principal.getName())));
  }
}
