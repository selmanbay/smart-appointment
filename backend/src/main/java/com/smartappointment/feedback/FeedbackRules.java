package com.smartappointment.feedback;

import com.smartappointment.common.web.ForbiddenException;
import com.smartappointment.feedback.dto.RatedAppointment;

/**
 * SRS 2.5: only the customer who booked an appointment can rate it, only after it is completed, and
 * only once.
 */
final class FeedbackRules {

  private FeedbackRules() {}

  /** 403 for another account; 409 NOT_COMPLETED or ALREADY_GIVEN otherwise. */
  static void requireRatable(RatedAppointment appointment, Long callerUserId, boolean isRated) {
    if (!appointment.customerId().equals(callerUserId)) {
      throw new ForbiddenException("Only the customer who booked the appointment can rate it.");
    }
    if (!appointment.isCompleted()) {
      throw FeedbackProblem.NOT_COMPLETED.exception();
    }
    if (isRated) {
      throw FeedbackProblem.ALREADY_GIVEN.exception();
    }
  }
}
