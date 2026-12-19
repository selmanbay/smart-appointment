package com.smartappointment.feedback;

import com.smartappointment.common.web.BusinessRuleException;

/** The feedback rules of SRS 2.5 that can reject a rating; each answers 409. */
enum FeedbackProblem {
  NOT_COMPLETED(
      "Appointment not completed", "You can rate an appointment only after it is completed."),
  ALREADY_GIVEN("Feedback already given", "You have already rated this appointment.");

  private final String title;
  private final String detail;

  FeedbackProblem(String title, String detail) {
    this.title = title;
    this.detail = detail;
  }

  BusinessRuleException exception() {
    return new BusinessRuleException(name(), title, detail);
  }
}
