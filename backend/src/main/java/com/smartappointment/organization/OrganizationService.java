package com.smartappointment.organization;

import com.smartappointment.common.web.ResourceNotFoundException;
import com.smartappointment.organization.dto.OrganizationResponse;
import com.smartappointment.organization.dto.WaitingEstimateSettings;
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
    return toResponse(find(organizationId), null);
  }

  /** The organization's time zone, in which slots are generated (AGENT_RULES section 8). */
  @Transactional(readOnly = true)
  public ZoneId getTimezone(Long organizationId) {
    return ZoneId.of(find(organizationId).getTimezone());
  }

  /** How the organization wants its waiting estimates made (ADR-0023). */
  @Transactional(readOnly = true)
  public WaitingEstimateSettings getWaitingEstimateSettings(Long organizationId) {
    Organization organization = find(organizationId);
    return new WaitingEstimateSettings(
        organization.getLastServiceWeight(), organization.getTrainingServices());
  }

  /** The caller has already checked that the account owns the organization. */
  @Transactional
  public void updateWaitingEstimateSettings(Long organizationId, WaitingEstimateSettings settings) {
    Organization organization = find(organizationId);
    organization.setLastServiceWeight(settings.lastServiceWeight());
    organization.setTrainingServices(settings.trainingServices());
  }

  @Transactional(readOnly = true)
  public boolean existsById(Long organizationId) {
    return organizationRepository.existsById(organizationId);
  }

  private Organization find(Long organizationId) {
    return organizationRepository
        .findById(organizationId)
        .orElseThrow(() -> new ResourceNotFoundException("Organization", organizationId));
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
