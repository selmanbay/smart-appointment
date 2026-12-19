package com.smartappointment.booking;

import com.smartappointment.auth.AccountService;
import com.smartappointment.auth.dto.AccountResponse;
import com.smartappointment.catalog.StaffLookupService;
import com.smartappointment.catalog.dto.StaffMemberSummary;
import com.smartappointment.common.web.ResourceNotFoundException;
import com.smartappointment.organization.OrganizationService;
import java.time.ZoneId;
import java.util.Map;
import java.util.stream.Collectors;
import org.springframework.stereotype.Component;

/** Collects what schedule change operations need from the catalog, organization and auth. */
@Component
class StaffScheduleContextLoader {

  private final StaffLookupService staffLookupService;
  private final OrganizationService organizationService;
  private final AccountService accountService;

  StaffScheduleContextLoader(
      StaffLookupService staffLookupService,
      OrganizationService organizationService,
      AccountService accountService) {
    this.staffLookupService = staffLookupService;
    this.organizationService = organizationService;
    this.accountService = accountService;
  }

  /** 404 for a missing staff member. */
  StaffScheduleContext load(Long staffId, Long callerUserId) {
    StaffMemberSummary staff =
        staffLookupService
            .findMemberSummary(staffId)
            .orElseThrow(() -> new ResourceNotFoundException("Staff", staffId));
    Long organizationId =
        staffLookupService
            .findOrganizationId(staffId)
            .orElseThrow(() -> new ResourceNotFoundException("Staff", staffId));
    return new StaffScheduleContext(
        staffId,
        staff.fullName(),
        organizationId,
        organizationService.getTimezone(organizationId),
        accountService.currentAccount(callerUserId));
  }

  AccountResponse viewer(Long callerUserId) {
    return accountService.currentAccount(callerUserId);
  }

  ZoneId zone(Long organizationId) {
    return organizationService.getTimezone(organizationId);
  }

  /** Name by staff id of every staff member of the organization, active or not. */
  Map<Long, String> staffNames(Long organizationId) {
    return staffLookupService.findOrganizationMembers(organizationId).stream()
        .collect(Collectors.toMap(StaffMemberSummary::staffId, StaffMemberSummary::fullName));
  }
}
