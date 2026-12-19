package com.smartappointment.common.security;

/**
 * Finds the {@link Caller} for a user id. The auth feature implements it; features that auth itself
 * depends on (catalog, organization) check permissions through this interface, so the feature graph
 * stays free of cycles (ADR-0001).
 */
public interface CallerAccounts {

  /** 404 when the account no longer exists. */
  Caller find(Long userId);
}
