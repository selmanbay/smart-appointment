package com.smartappointment.organization.dto;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.Size;
import java.util.Locale;

/**
 * Query parameters of GET /api/v1/organizations (UC-16): text matched against the organization and
 * owner names, the active flag, and the page (0 and 20 when absent).
 */
public record OrganizationQuery(
    @Size(max = 100) String query,
    Boolean isActive,
    @Min(0) Integer page,
    @Min(1) @Max(100) Integer size) {

  private static final int FIRST_PAGE = 0;
  private static final int DEFAULT_SIZE = 20;

  public int pageOrDefault() {
    return page == null ? FIRST_PAGE : page;
  }

  public int sizeOrDefault() {
    return size == null ? DEFAULT_SIZE : size;
  }

  /** A case-insensitive LIKE pattern with % and _ taken literally; null without a query. */
  public String likePattern() {
    if (query == null || query.isBlank()) {
      return null;
    }
    String escaped =
        query.trim().toLowerCase(Locale.ROOT).replace("\\", "\\\\").replace("%", "\\%");
    return "%" + escaped.replace("_", "\\_") + "%";
  }
}
