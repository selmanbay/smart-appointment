package com.smartappointment.feedback;

import static java.util.stream.Collectors.toMap;

import com.smartappointment.feedback.dto.StaffAppointmentRating;
import com.smartappointment.feedback.dto.StaffRating;
import java.time.Instant;
import java.util.Collection;
import java.util.List;
import java.util.Map;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * Ratings other features read: the tie-break in staff ranking (UC-18), feedback flags and the
 * workload figures (F10).
 */
@Service
public class FeedbackService {

  private final FeedbackRepository feedbackRepository;

  public FeedbackService(FeedbackRepository feedbackRepository) {
    this.feedbackRepository = feedbackRepository;
  }

  /** Staff members without any rating are absent from the map. */
  @Transactional(readOnly = true)
  public Map<Long, Double> findMeanRatingByStaffId(Collection<Long> staffIds) {
    if (staffIds.isEmpty()) {
      return Map.of();
    }
    return feedbackRepository.findMeanRatings(staffIds).stream()
        .collect(toMap(StaffRating::staffId, StaffRating::meanRating));
  }

  /** F10: one entry per rated appointment of the organization that starts in [from, until). */
  @Transactional(readOnly = true)
  public List<StaffAppointmentRating> findRatingsStartingBetween(
      Long organizationId, Instant from, Instant until) {
    return feedbackRepository.findRatingsStartingBetween(organizationId, from, until);
  }

  @Transactional(readOnly = true)
  public boolean hasFeedback(Long appointmentId) {
    return feedbackRepository.existsByAppointmentId(appointmentId);
  }
}
