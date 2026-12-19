package com.smartappointment.feedback;

import com.smartappointment.common.web.PageMetadata;
import com.smartappointment.common.web.ResourceNotFoundException;
import com.smartappointment.feedback.dto.FeedbackPageResponse;
import com.smartappointment.feedback.dto.FeedbackQuery;
import com.smartappointment.feedback.dto.FeedbackResponse;
import com.smartappointment.feedback.dto.FeedbackRow;
import com.smartappointment.organization.OrganizationService;
import java.time.ZoneId;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Component;

/**
 * Builds the contract's Feedback view from stored rows; {@code createdAt} carries the
 * organization's offset.
 */
@Component
class FeedbackViews {

  private final FeedbackRepository feedbackRepository;
  private final OrganizationService organizationService;

  FeedbackViews(FeedbackRepository feedbackRepository, OrganizationService organizationService) {
    this.feedbackRepository = feedbackRepository;
    this.organizationService = organizationService;
  }

  FeedbackResponse view(Long feedbackId) {
    FeedbackRow row =
        feedbackRepository
            .findRow(feedbackId)
            .orElseThrow(() -> new ResourceNotFoundException("Feedback", feedbackId));
    return toResponse(row, organizationService.getTimezone(row.organizationId()));
  }

  /** Newest first; only one staff member's ratings when the query names one. */
  FeedbackPageResponse page(Long organizationId, FeedbackQuery query) {
    PageRequest pageRequest = PageRequest.of(query.pageOrDefault(), query.sizeOrDefault());
    Page<FeedbackRow> rows =
        query.staffId() == null
            ? feedbackRepository.findOrganizationRows(organizationId, pageRequest)
            : feedbackRepository.findStaffRows(organizationId, query.staffId(), pageRequest);
    ZoneId zone = organizationService.getTimezone(organizationId);
    return new FeedbackPageResponse(
        rows.getContent().stream().map(row -> toResponse(row, zone)).toList(),
        PageMetadata.from(rows));
  }

  private static FeedbackResponse toResponse(FeedbackRow row, ZoneId zone) {
    return new FeedbackResponse(
        row.feedbackId(),
        row.appointmentId(),
        row.staffName(),
        row.serviceName(),
        row.rating(),
        row.comment(),
        row.createdAt().atZone(zone).toOffsetDateTime());
  }
}
