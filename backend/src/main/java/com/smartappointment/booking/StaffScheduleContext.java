package com.smartappointment.booking;

import com.smartappointment.auth.dto.AccountResponse;
import java.time.ZoneId;

/** A staff member whose schedule is being changed, and who is changing it (UC-9, UC-10). */
record StaffScheduleContext(
    Long staffId, String staffName, Long organizationId, ZoneId zone, AccountResponse viewer) {

  boolean isStaffMember() {
    return staffId.equals(viewer.staffId());
  }

  boolean isOwner() {
    return AccessRules.isOrganizationOwner(viewer, organizationId);
  }
}
