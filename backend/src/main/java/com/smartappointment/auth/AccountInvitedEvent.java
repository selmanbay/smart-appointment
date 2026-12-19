package com.smartappointment.auth;

/**
 * Published when an owner or the system admin creates an account for someone else (UC-11, UC-16).
 * The notification feature e-mails the temporary password after the account has committed
 * (ADR-0020). The event lives in auth so that notification depends on auth and not the other way.
 */
public record AccountInvitedEvent(String email, String fullName, String temporaryPassword) {

  /** Keeps the temporary password out of logs. */
  @Override
  public String toString() {
    return "AccountInvitedEvent[email=" + email + "]";
  }
}
