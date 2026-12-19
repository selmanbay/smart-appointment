package com.smartappointment.auth.dto;

import com.smartappointment.auth.UserRole;
import java.util.Objects;

/** The signed-in account (contract: Account). */
public record AccountResponse(
    Long userId,
    String fullName,
    String email,
    String phone,
    UserRole role,
    Long organizationId,
    Long staffId) {

  /** UC-14, UC-15: the owner of the given organization. */
  public boolean isOwnerOf(Long organizationId) {
    return role == UserRole.ORGANIZATION_OWNER
        && Objects.equals(this.organizationId, organizationId);
  }
}
