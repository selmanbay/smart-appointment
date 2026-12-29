package com.smartappointment.organization;

import com.smartappointment.common.web.BadRequestException;
import com.smartappointment.common.web.ResourceNotFoundException;
import com.smartappointment.organization.dto.CreateOrganizationRequest;
import com.smartappointment.organization.dto.OrganizationResponse;
import com.smartappointment.organization.dto.UpdateOrganizationRequest;
import java.time.DateTimeException;
import java.time.ZoneId;
import java.util.List;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * Contract operations createOrganization and updateOrganization (UC-13, UC-16). An organization is
 * never deleted; the admin sets {@code isActive} to false.
 */
@Service
public class OrganizationSettingsService {

  private final OrganizationRepository organizationRepository;
  private final OwnerAccounts ownerAccounts;
  private final OrganizationPermissions organizationPermissions;

  OrganizationSettingsService(
      OrganizationRepository organizationRepository,
      OwnerAccounts ownerAccounts,
      OrganizationPermissions organizationPermissions) {
    this.organizationRepository = organizationRepository;
    this.ownerAccounts = ownerAccounts;
    this.organizationPermissions = organizationPermissions;
  }

  /** Creates the owner account too (ADR-0020); 409 when its e-mail is taken. */
  @Transactional
  public OrganizationResponse createOrganization(
      CreateOrganizationRequest request, Long callerUserId) {
    organizationPermissions.requireSystemAdmin(callerUserId);
    Organization organization =
        new Organization(request.name().trim(), validTimezone(request.timezone()));
    organization.setAddress(request.address());
    organizationRepository.saveAndFlush(organization);
    ownerAccounts.createOwnerAccount(
        request.owner().fullName(), request.owner().email(), organization.getOrganizationId());
    return OrganizationService.toResponse(organization, request.owner().fullName().trim());
  }

  /**
   * 400 for an empty body, 404 for a missing organization, 403 per {@link OrganizationPermissions}.
   */
  @Transactional
  public OrganizationResponse updateOrganization(
      Long organizationId, UpdateOrganizationRequest request, Long callerUserId) {
    if (!request.hasChanges()) {
      throw new BadRequestException("Send at least one field.");
    }
    Organization organization =
        organizationRepository
            .findById(organizationId)
            .orElseThrow(() -> new ResourceNotFoundException("Organization", organizationId));
    organizationPermissions.requireEditor(
        organizationId, callerUserId, request.changesAdminFields());
    applyProfile(organization, request);
    if (request.isActive() != null) {
      organization.setActive(request.isActive());
    }
    if (request.ownerUserId() != null) {
      ownerAccounts.assignOwner(request.ownerUserId(), organizationId);
    }
    String ownerName = ownerAccounts.findOwnerNames(List.of(organizationId)).get(organizationId);
    return OrganizationService.toResponse(organization, ownerName);
  }

  private static void applyProfile(Organization organization, UpdateOrganizationRequest request) {
    if (request.name() != null) {
      organization.setName(request.name().trim());
    }
    if (request.address() != null) {
      organization.setAddress(request.address());
    }
    if (request.timezone() != null) {
      organization.setTimezone(validTimezone(request.timezone()));
    }
    if (request.logoUrl() != null) {
      organization.setLogo(request.logoUrl().isEmpty() ? null : request.logoUrl());
    }
    if (request.terminology() != null) {
      organization.setTerminology(request.terminology());
    }
  }

  /** An IANA time zone such as Europe/Istanbul; slots are generated in it (AGENT_RULES 8). */
  private static String validTimezone(String timezone) {
    try {
      return ZoneId.of(timezone.trim()).getId();
    } catch (DateTimeException exception) {
      throw new BadRequestException("Unknown time zone: " + timezone);
    }
  }
}
