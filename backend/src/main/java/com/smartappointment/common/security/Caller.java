package com.smartappointment.common.security;

import java.util.Objects;

/**
 * The signed-in account as permission checks need it: its role, organization and staff record. Read
 * from the database on each request, so a changed role or owner applies at once.
 */
public record Caller(Long userId, String role, Long organizationId, Long staffId) {

  static final String SYSTEM_ADMIN = "SYSTEM_ADMIN";
  static final String ORGANIZATION_OWNER = "ORGANIZATION_OWNER";

  public boolean isSystemAdmin() {
    return SYSTEM_ADMIN.equals(role);
  }

  /** UC-11, UC-12: the owner of the given organization. */
  public boolean isOwnerOf(Long organizationId) {
    return ORGANIZATION_OWNER.equals(role) && Objects.equals(this.organizationId, organizationId);
  }

  /** UC-9: the account acts as the given staff member. */
  public boolean isStaffMember(Long staffId) {
    return this.staffId != null && this.staffId.equals(staffId);
  }
}
