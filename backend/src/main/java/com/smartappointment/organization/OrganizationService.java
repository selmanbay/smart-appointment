package com.smartappointment.organization;

import com.smartappointment.common.web.ResourceNotFoundException;
import com.smartappointment.organization.dto.OrganizationResponse;
import java.time.ZoneId;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/** Contract operation getOrganization and the organization-existence check other features use. */
@Service
public class OrganizationService {

  private final OrganizationRepository organizationRepository;

  public OrganizationService(OrganizationRepository organizationRepository) {
    this.organizationRepository = organizationRepository;
  }

  @Transactional(readOnly = true)
  public OrganizationResponse getOrganization(Long organizationId) {
    Organization organization =
        organizationRepository
            .findById(organizationId)
            .orElseThrow(() -> new ResourceNotFoundException("Organization", organizationId));
    return toResponse(organization, null);
  }

  /** The organization's time zone, in which slots are generated (AGENT_RULES section 8). */
  @Transactional(readOnly = true)
  public ZoneId getTimezone(Long organizationId) {
    return organizationRepository
        .findById(organizationId)
        .map(organization -> ZoneId.of(organization.getTimezone()))
        .orElseThrow(() -> new ResourceNotFoundException("Organization", organizationId));
  }

  @Transactional(readOnly = true)
  public boolean existsById(Long organizationId) {
    return organizationRepository.existsById(organizationId);
  }

  /** The public profile leaves {@code ownerName} null; admin and owner views fill it in. */
  static OrganizationResponse toResponse(Organization organization, String ownerName) {
    return new OrganizationResponse(
        organization.getOrganizationId(),
        organization.getName(),
        organization.getAddress(),
        organization.getTimezone(),
        organization.getLogo(),
        organization.getTerminology(),
        ownerName,
        organization.isActive());
  }
}
