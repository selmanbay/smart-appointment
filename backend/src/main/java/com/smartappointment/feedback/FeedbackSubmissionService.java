package com.smartappointment.feedback;

import com.smartappointment.common.web.ResourceNotFoundException;
import com.smartappointment.feedback.dto.FeedbackRequest;
import com.smartappointment.feedback.dto.FeedbackResponse;
import com.smartappointment.feedback.dto.RatedAppointment;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/** Contract operation submitFeedback (UC-7, F11). */
@Service
public class FeedbackSubmissionService {

  private final FeedbackRepository feedbackRepository;
  private final FeedbackViews feedbackViews;

  FeedbackSubmissionService(FeedbackRepository feedbackRepository, FeedbackViews feedbackViews) {
    this.feedbackRepository = feedbackRepository;
    this.feedbackViews = feedbackViews;
  }

  /**
   * 404 for a missing appointment, then {@link FeedbackRules#requireRatable}. A blank comment is
   * stored as none.
   */
  @Transactional
  public FeedbackResponse submitFeedback(
      Long appointmentId, Long callerUserId, FeedbackRequest request) {
    RatedAppointment appointment =
        feedbackRepository
            .findRatedAppointment(appointmentId)
            .orElseThrow(() -> new ResourceNotFoundException("Appointment", appointmentId));
    FeedbackRules.requireRatable(
        appointment, callerUserId, feedbackRepository.existsByAppointmentId(appointmentId));
    Feedback feedback = new Feedback(appointmentId, request.rating().shortValue());
    feedback.setComment(blankToNull(request.comment()));
    return feedbackViews.view(save(feedback).getFeedbackId());
  }

  /** The unique key on appt_id turns a concurrent second rating into ALREADY_GIVEN. */
  private Feedback save(Feedback feedback) {
    try {
      return feedbackRepository.saveAndFlush(feedback);
    } catch (DataIntegrityViolationException duplicate) {
      throw FeedbackProblem.ALREADY_GIVEN.exception();
    }
  }

  private static String blankToNull(String comment) {
    return comment == null || comment.isBlank() ? null : comment.strip();
  }
}
