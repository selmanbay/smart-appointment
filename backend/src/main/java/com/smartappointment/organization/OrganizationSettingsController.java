package com.smartappointment.organization;

import com.smartappointment.organization.dto.CreateOrganizationRequest;
import com.smartappointment.organization.dto.OrganizationResponse;
import com.smartappointment.organization.dto.UpdateOrganizationRequest;
import jakarta.validation.Valid;
import java.security.Principal;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RestController;

/** Contract operations createOrganization and updateOrganization. The principal is the user id. */
@RestController
public class OrganizationSettingsController {

  private static final int CREATED = 201;

  private final OrganizationSettingsService organizationSettingsService;

  public OrganizationSettingsController(OrganizationSettingsService organizationSettingsService) {
    this.organizationSettingsService = organizationSettingsService;
  }

  @PostMapping("/api/v1/organizations")
  public ResponseEntity<OrganizationResponse> createOrganization(
      @Valid @RequestBody CreateOrganizationRequest request, Principal principal) {
    return ResponseEntity.status(CREATED)
        .body(
            organizationSettingsService.createOrganization(
                request, Long.valueOf(principal.getName())));
  }

  @PatchMapping("/api/v1/organizations/{organizationId}")
  public OrganizationResponse updateOrganization(
      @PathVariable Long organizationId,
      @Valid @RequestBody UpdateOrganizationRequest request,
      Principal principal) {
    return organizationSettingsService.updateOrganization(
        organizationId, request, Long.valueOf(principal.getName()));
  }
}
