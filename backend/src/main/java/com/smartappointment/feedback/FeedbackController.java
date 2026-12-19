package com.smartappointment.feedback;

import com.smartappointment.feedback.dto.FeedbackRequest;
import com.smartappointment.feedback.dto.FeedbackResponse;
import jakarta.validation.Valid;
import java.security.Principal;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

/** Contract operation submitFeedback. The principal name is the token subject (user id). */
@RestController
public class FeedbackController {

  private final FeedbackSubmissionService feedbackSubmissionService;

  public FeedbackController(FeedbackSubmissionService feedbackSubmissionService) {
    this.feedbackSubmissionService = feedbackSubmissionService;
  }

  @PostMapping("/api/v1/appointments/{appointmentId}/feedback")
  @ResponseStatus(HttpStatus.CREATED)
  public FeedbackResponse submitFeedback(
      @PathVariable Long appointmentId,
      Principal principal,
      @Valid @RequestBody FeedbackRequest request) {
    return feedbackSubmissionService.submitFeedback(
        appointmentId, Long.valueOf(principal.getName()), request);
  }
}
