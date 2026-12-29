package com.smartappointment.catalog;

import com.smartappointment.catalog.dto.WaitingEstimateResponse;
import com.smartappointment.organization.dto.WaitingEstimateSettings;
import jakarta.validation.Valid;
import java.security.Principal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

/**
 * Contract operations getWaitingEstimate and updateWaitingEstimate. The principal is the user id.
 */
@RestController
@RequestMapping("/api/v1/organizations/{organizationId}/waiting-estimate")
public class WaitingEstimateController {

  private final WaitingEstimateService waitingEstimateService;

  public WaitingEstimateController(WaitingEstimateService waitingEstimateService) {
    this.waitingEstimateService = waitingEstimateService;
  }

  @GetMapping
  public WaitingEstimateResponse getWaitingEstimate(
      @PathVariable Long organizationId, Principal principal) {
    return waitingEstimateService.getWaitingEstimate(
        organizationId, Long.valueOf(principal.getName()));
  }

  @PutMapping
  public WaitingEstimateResponse updateWaitingEstimate(
      @PathVariable Long organizationId,
      @Valid @RequestBody WaitingEstimateSettings settings,
      Principal principal) {
    return waitingEstimateService.updateWaitingEstimate(
        organizationId, settings, Long.valueOf(principal.getName()));
  }
}
