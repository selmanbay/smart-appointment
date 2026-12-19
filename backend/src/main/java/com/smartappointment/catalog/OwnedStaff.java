package com.smartappointment.catalog;

import com.smartappointment.common.web.ResourceNotFoundException;
import org.springframework.stereotype.Component;

/** Loads a staff member the caller may manage: 404 when missing, 403 unless the caller owns it. */
@Component
class OwnedStaff {

  private final StaffRepository staffRepository;
  private final CatalogPermissions catalogPermissions;

  OwnedStaff(StaffRepository staffRepository, CatalogPermissions catalogPermissions) {
    this.staffRepository = staffRepository;
    this.catalogPermissions = catalogPermissions;
  }

  StaffAccountRow load(Long staffId, Long callerUserId) {
    StaffAccountRow row =
        staffRepository
            .findStaffAccount(staffId)
            .orElseThrow(() -> new ResourceNotFoundException("Staff", staffId));
    catalogPermissions.requireOwner(organizationOf(staffId), callerUserId);
    return row;
  }

  Long organizationOf(Long staffId) {
    return staffRepository
        .findOrganizationId(staffId)
        .orElseThrow(() -> new ResourceNotFoundException("Staff", staffId));
  }
}
