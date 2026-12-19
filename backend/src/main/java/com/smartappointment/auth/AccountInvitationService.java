package com.smartappointment.auth;

import com.smartappointment.catalog.StaffAccounts;
import java.security.SecureRandom;
import java.util.Base64;
import java.util.Locale;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * Accounts that an owner or the system admin creates for someone else (UC-11, UC-16). The new
 * account gets a random temporary password, e-mailed after commit (ADR-0020).
 */
@Service
public class AccountInvitationService implements StaffAccounts {

  /** 12 random bytes: a 16-character password with 96 bits of entropy. */
  private static final int TEMPORARY_PASSWORD_BYTES = 12;

  private final NewAccounts newAccounts;
  private final ApplicationEventPublisher eventPublisher;
  private final SecureRandom random = new SecureRandom();

  AccountInvitationService(NewAccounts newAccounts, ApplicationEventPublisher eventPublisher) {
    this.newAccounts = newAccounts;
    this.eventPublisher = eventPublisher;
  }

  @Override
  @Transactional
  public Long createStaffAccount(String fullName, String email, Long organizationId) {
    return invite(fullName, email, UserRole.STAFF, organizationId);
  }

  /** 409 when the e-mail address already has an account. Returns the new user id. */
  @Transactional
  Long invite(String fullName, String email, UserRole role, Long organizationId) {
    String temporaryPassword = newTemporaryPassword();
    NewAccount account =
        new NewAccount(fullName, email.trim().toLowerCase(Locale.ROOT), null, role, organizationId);
    AppUser user = newAccounts.create(account, temporaryPassword);
    eventPublisher.publishEvent(
        new AccountInvitedEvent(user.getEmail(), user.getFullName(), temporaryPassword));
    return user.getUserId();
  }

  private String newTemporaryPassword() {
    byte[] bytes = new byte[TEMPORARY_PASSWORD_BYTES];
    random.nextBytes(bytes);
    return Base64.getUrlEncoder().withoutPadding().encodeToString(bytes);
  }
}
