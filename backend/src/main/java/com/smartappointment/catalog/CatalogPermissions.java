package com.smartappointment.catalog;

import com.smartappointment.common.security.CallerAccounts;
import com.smartappointment.common.web.ForbiddenException;
import org.springframework.stereotype.Component;

/**
 * Services and staff are managed by the organization's owner only (UC-11, UC-12). A missing
 * organization has no owner, so it answers 403 like any organization that is not the caller's.
 */
@Component
class CatalogPermissions {

  private final CallerAccounts callerAccounts;

  CatalogPermissions(CallerAccounts callerAccounts) {
    this.callerAccounts = callerAccounts;
  }

  void requireOwner(Long organizationId, Long callerUserId) {
    if (!callerAccounts.find(callerUserId).isOwnerOf(organizationId)) {
      throw new ForbiddenException(
          "Only the organization's owner can manage its services and staff.");
    }
  }
}
