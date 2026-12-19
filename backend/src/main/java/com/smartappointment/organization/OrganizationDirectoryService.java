package com.smartappointment.organization;

import com.smartappointment.common.web.PageMetadata;
import com.smartappointment.organization.dto.OrganizationPageResponse;
import com.smartappointment.organization.dto.OrganizationQuery;
import java.util.Map;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/** Contract operation listOrganizations (UC-16), for the system admin. */
@Service
public class OrganizationDirectoryService {

  private final OrganizationRepository organizationRepository;
  private final OwnerAccounts ownerAccounts;
  private final OrganizationPermissions organizationPermissions;

  OrganizationDirectoryService(
      OrganizationRepository organizationRepository,
      OwnerAccounts ownerAccounts,
      OrganizationPermissions organizationPermissions) {
    this.organizationRepository = organizationRepository;
    this.ownerAccounts = ownerAccounts;
    this.organizationPermissions = organizationPermissions;
  }

  @Transactional(readOnly = true)
  public OrganizationPageResponse listOrganizations(OrganizationQuery query, Long callerUserId) {
    organizationPermissions.requireSystemAdmin(callerUserId);
    Page<Organization> page =
        organizationRepository.search(
            query.likePattern(),
            query.isActive(),
            PageRequest.of(query.pageOrDefault(), query.sizeOrDefault()));
    Map<Long, String> ownerNames =
        ownerAccounts.findOwnerNames(
            page.getContent().stream().map(Organization::getOrganizationId).toList());
    return new OrganizationPageResponse(
        page.getContent().stream()
            .map(organization ->
                OrganizationService.toResponse(
                    organization, ownerNames.get(organization.getOrganizationId())))
            .toList(),
        PageMetadata.from(page));
  }
}
