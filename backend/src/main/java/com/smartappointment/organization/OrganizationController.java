package com.smartappointment.organization;

import com.smartappointment.organization.dto.OrganizationPageResponse;
import com.smartappointment.organization.dto.OrganizationQuery;
import com.smartappointment.organization.dto.OrganizationResponse;
import jakarta.validation.Valid;
import java.security.Principal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

/** Contract operations getOrganization and listOrganizations. */
@RestController
@RequestMapping("/api/v1/organizations")
public class OrganizationController {

  private final OrganizationService organizationService;
  private final OrganizationDirectoryService organizationDirectoryService;

  public OrganizationController(
      OrganizationService organizationService,
      OrganizationDirectoryService organizationDirectoryService) {
    this.organizationService = organizationService;
    this.organizationDirectoryService = organizationDirectoryService;
  }

  @GetMapping("/{organizationId}")
  public OrganizationResponse getOrganization(@PathVariable Long organizationId) {
    return organizationService.getOrganization(organizationId);
  }

  @GetMapping
  public OrganizationPageResponse listOrganizations(
      @Valid OrganizationQuery query, Principal principal) {
    return organizationDirectoryService.listOrganizations(query, Long.valueOf(principal.getName()));
  }
}
