package com.smartappointment.analytics;

import com.smartappointment.analytics.dto.DurationSuggestion;
import java.security.Principal;
import java.util.List;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RestController;

/** Contract operation listDurationSuggestions. The principal name is the user id. */
@RestController
public class DurationSuggestionController {

  private final DurationSuggestionService durationSuggestionService;

  public DurationSuggestionController(DurationSuggestionService durationSuggestionService) {
    this.durationSuggestionService = durationSuggestionService;
  }

  @GetMapping("/api/v1/organizations/{organizationId}/duration-suggestions")
  public List<DurationSuggestion> listDurationSuggestions(
      @PathVariable Long organizationId, Principal principal) {
    return durationSuggestionService.listSuggestions(
        organizationId, Long.valueOf(principal.getName()));
  }
}
