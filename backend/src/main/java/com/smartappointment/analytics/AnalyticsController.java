package com.smartappointment.analytics;

import com.smartappointment.analytics.dto.AnalyticsResponse;
import java.security.Principal;
import java.time.LocalDate;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

/** Contract operation getAnalytics. The principal name is the token subject (user id). */
@RestController
public class AnalyticsController {

  private final AnalyticsService analyticsService;

  public AnalyticsController(AnalyticsService analyticsService) {
    this.analyticsService = analyticsService;
  }

  @GetMapping("/api/v1/organizations/{organizationId}/analytics")
  public AnalyticsResponse getAnalytics(
      @PathVariable Long organizationId,
      Principal principal,
      @RequestParam LocalDate from,
      @RequestParam LocalDate to) {
    return analyticsService.getAnalytics(
        organizationId, from, to, Long.valueOf(principal.getName()));
  }
}
