package com.smartappointment.booking;

import com.smartappointment.booking.dto.ScheduleChangeRequestResponse;
import com.smartappointment.booking.dto.ScheduleDecisionRequest;
import jakarta.validation.Valid;
import java.security.Principal;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RestController;

/** Contract operation decideScheduleChangeRequest. The principal is the user id. */
@RestController
public class ScheduleChangeReviewController {

  private final ScheduleChangeReviewService scheduleChangeReviewService;

  public ScheduleChangeReviewController(ScheduleChangeReviewService scheduleChangeReviewService) {
    this.scheduleChangeReviewService = scheduleChangeReviewService;
  }

  @PostMapping("/api/v1/schedule-change-requests/{requestId}/decision")
  public ScheduleChangeRequestResponse decideScheduleChangeRequest(
      @PathVariable Long requestId,
      @Valid @RequestBody ScheduleDecisionRequest request,
      Principal principal) {
    return scheduleChangeReviewService.decide(
        requestId, request.decision(), Long.valueOf(principal.getName()));
  }
}
