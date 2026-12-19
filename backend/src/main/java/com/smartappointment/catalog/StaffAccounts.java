package com.smartappointment.catalog;

/**
 * Creates the sign-in account of a new staff member (UC-11). The auth feature implements it, since
 * auth already depends on catalog (ADR-0001, ADR-0020).
 */
public interface StaffAccounts {

  /** A STAFF account of the organization; 409 when the e-mail is taken. Returns its user id. */
  Long createStaffAccount(String fullName, String email, Long organizationId);
}
