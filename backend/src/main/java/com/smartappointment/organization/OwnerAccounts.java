package com.smartappointment.organization;

import java.util.Collection;
import java.util.Map;

/**
 * The owner accounts of organizations (UC-16). The auth feature implements it, so organization does
 * not depend on auth (ADR-0001, ADR-0020).
 */
public interface OwnerAccounts {

  /** An ORGANIZATION_OWNER account; 409 when the e-mail is taken. Returns its user id. */
  Long createOwnerAccount(String fullName, String email, Long organizationId);

  /**
   * Makes a customer account the organization's owner; the previous owner becomes a customer. 404
   * for an unknown account, 409 when it is staff, an admin or another organization's owner.
   */
  void assignOwner(Long userId, Long organizationId);

  /** Owner name by organization id; organizations without an owner are left out. */
  Map<Long, String> findOwnerNames(Collection<Long> organizationIds);
}
