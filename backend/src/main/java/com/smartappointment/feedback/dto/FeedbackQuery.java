package com.smartappointment.feedback.dto;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;

/**
 * Query parameters of GET /api/v1/organizations/{organizationId}/feedback: an optional staff filter
 * and the page (contract: Page, Size; 0 and 20 when absent).
 */
public record FeedbackQuery(Long staffId, @Min(0) Integer page, @Min(1) @Max(100) Integer size) {

  private static final int FIRST_PAGE = 0;
  private static final int DEFAULT_SIZE = 20;

  public int pageOrDefault() {
    return page == null ? FIRST_PAGE : page;
  }

  public int sizeOrDefault() {
    return size == null ? DEFAULT_SIZE : size;
  }
}
