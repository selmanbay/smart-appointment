package com.smartappointment.feedback;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import com.smartappointment.common.web.BusinessRuleException;
import com.smartappointment.common.web.ForbiddenException;
import com.smartappointment.common.web.ResourceNotFoundException;
import com.smartappointment.feedback.dto.FeedbackRequest;
import com.smartappointment.feedback.dto.FeedbackResponse;
import com.smartappointment.feedback.dto.RatedAppointment;
import java.time.OffsetDateTime;
import java.util.Optional;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.dao.DataIntegrityViolationException;

/** UC-7: only the customer who booked an appointment rates it, once, after completion. */
@ExtendWith(MockitoExtension.class)
class FeedbackSubmissionServiceTest {

  private static final long APPOINTMENT_ID = 42L;
  private static final long CUSTOMER_ID = 9L;
  private static final FeedbackResponse VIEW =
      new FeedbackResponse(
          5L,
          APPOINTMENT_ID,
          "Maya Chen",
          "Academic advising",
          4,
          "Helpful",
          OffsetDateTime.parse("2026-12-01T13:00+03:00"));

  @Mock private FeedbackRepository feedbackRepository;
  @Mock private FeedbackViews feedbackViews;
  @InjectMocks private FeedbackSubmissionService service;

  @Test
  void theCustomerRatesACompletedAppointment() {
    givenAppointment(true);
    when(feedbackRepository.saveAndFlush(any())).thenAnswer(call -> call.getArgument(0));
    when(feedbackViews.view(any())).thenReturn(VIEW);

    FeedbackResponse response =
        service.submitFeedback(APPOINTMENT_ID, CUSTOMER_ID, new FeedbackRequest(4, " Helpful "));

    Feedback saved = savedFeedback();
    assertThat(saved.getAppointmentId()).isEqualTo(APPOINTMENT_ID);
    assertThat(saved.getRating()).isEqualTo((short) 4);
    assertThat(saved.getComment()).isEqualTo("Helpful");
    assertThat(response).isEqualTo(VIEW);
  }

  @Test
  void aBlankCommentIsStoredAsNone() {
    givenAppointment(true);
    when(feedbackRepository.saveAndFlush(any())).thenAnswer(call -> call.getArgument(0));
    when(feedbackViews.view(any())).thenReturn(VIEW);

    service.submitFeedback(APPOINTMENT_ID, CUSTOMER_ID, new FeedbackRequest(5, "   "));

    assertThat(savedFeedback().getComment()).isNull();
  }

  @Test
  void aMissingAppointmentIsNotFound() {
    when(feedbackRepository.findRatedAppointment(APPOINTMENT_ID)).thenReturn(Optional.empty());

    assertThatThrownBy(() -> service.submitFeedback(APPOINTMENT_ID, CUSTOMER_ID, rating(5)))
        .isInstanceOf(ResourceNotFoundException.class);
  }

  @Test
  void anotherAccountCannotRateIt() {
    givenAppointment(true);

    assertThatThrownBy(() -> service.submitFeedback(APPOINTMENT_ID, 77L, rating(5)))
        .isInstanceOf(ForbiddenException.class);
    verify(feedbackRepository, never()).saveAndFlush(any());
  }

  @Test
  void anAppointmentThatIsNotCompletedCannotBeRated() {
    givenAppointment(false);

    assertThatThrownBy(() -> service.submitFeedback(APPOINTMENT_ID, CUSTOMER_ID, rating(5)))
        .isInstanceOf(BusinessRuleException.class)
        .extracting("code")
        .isEqualTo("NOT_COMPLETED");
    verify(feedbackRepository, never()).saveAndFlush(any());
  }

  @Test
  void anAppointmentIsRatedOnlyOnce() {
    givenAppointment(true);
    when(feedbackRepository.existsByAppointmentId(APPOINTMENT_ID)).thenReturn(true);

    assertThatThrownBy(() -> service.submitFeedback(APPOINTMENT_ID, CUSTOMER_ID, rating(5)))
        .isInstanceOf(BusinessRuleException.class)
        .extracting("code")
        .isEqualTo("ALREADY_GIVEN");
    verify(feedbackRepository, never()).saveAndFlush(any());
  }

  @Test
  void aConcurrentSecondRatingIsAlreadyGiven() {
    givenAppointment(true);
    when(feedbackRepository.saveAndFlush(any()))
        .thenThrow(new DataIntegrityViolationException("uq_feedback_appt"));

    assertThatThrownBy(() -> service.submitFeedback(APPOINTMENT_ID, CUSTOMER_ID, rating(5)))
        .isInstanceOf(BusinessRuleException.class)
        .extracting("code")
        .isEqualTo("ALREADY_GIVEN");
  }

  private void givenAppointment(boolean isCompleted) {
    when(feedbackRepository.findRatedAppointment(APPOINTMENT_ID))
        .thenReturn(
            Optional.of(new RatedAppointment(APPOINTMENT_ID, CUSTOMER_ID, 1L, isCompleted)));
  }

  private Feedback savedFeedback() {
    ArgumentCaptor<Feedback> saved = ArgumentCaptor.forClass(Feedback.class);
    verify(feedbackRepository).saveAndFlush(saved.capture());
    return saved.getValue();
  }

  private static FeedbackRequest rating(int value) {
    return new FeedbackRequest(value, null);
  }
}
