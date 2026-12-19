package com.smartappointment.organization;

import com.smartappointment.common.security.Caller;
import com.smartappointment.common.security.CallerAccounts;
import com.smartappointment.common.web.ForbiddenException;
import org.springframework.stereotype.Component;

/** UC-16 is the system admin's; UC-13 lets an owner edit their own organization's profile. */
@Component
class OrganizationPermissions {

  private final CallerAccounts callerAccounts;

  OrganizationPermissions(CallerAccounts callerAccounts) {
    this.callerAccounts = callerAccounts;
  }

  void requireSystemAdmin(Long callerUserId) {
    if (!callerAccounts.find(callerUserId).isSystemAdmin()) {
      throw new ForbiddenException("Only the system admin can manage organizations.");
    }
  }

  /** The admin may change everything; the owner everything but the owner and the active flag. */
  void requireEditor(Long organizationId, Long callerUserId, boolean changesAdminFields) {
    Caller caller = callerAccounts.find(callerUserId);
    boolean isAllowed =
        caller.isSystemAdmin() || caller.isOwnerOf(organizationId) && !changesAdminFields;
    if (!isAllowed) {
      throw new ForbiddenException(
          "Only the system admin can change the owner or the active flag; the owner can edit the"
              + " profile.");
    }
  }
}
