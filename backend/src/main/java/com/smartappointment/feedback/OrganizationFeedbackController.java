package com.smartappointment.feedback;

import com.smartappointment.feedback.dto.FeedbackPageResponse;
import com.smartappointment.feedback.dto.FeedbackQuery;
import jakarta.validation.Valid;
import java.security.Principal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RestController;

/** Contract operation listFeedback. The principal name is the token subject (user id). */
@RestController
public class OrganizationFeedbackController {

  private final FeedbackListService feedbackListService;

  public OrganizationFeedbackController(FeedbackListService feedbackListService) {
    this.feedbackListService = feedbackListService;
  }

  @GetMapping("/api/v1/organizations/{organizationId}/feedback")
  public FeedbackPageResponse listFeedback(
      @PathVariable Long organizationId, Principal principal, @Valid FeedbackQuery query) {
    return feedbackListService.listFeedback(
        organizationId, Long.valueOf(principal.getName()), query);
  }
}
