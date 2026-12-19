package com.smartappointment.auth;

import com.smartappointment.common.web.BusinessRuleException;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;

/** Saves new accounts with a hashed password; one account per e-mail address (SRS Table 9). */
@Component
class NewAccounts {

  private final AppUserRepository appUserRepository;
  private final PasswordEncoder passwordEncoder;

  NewAccounts(AppUserRepository appUserRepository, PasswordEncoder passwordEncoder) {
    this.appUserRepository = appUserRepository;
    this.passwordEncoder = passwordEncoder;
  }

  /** 409 when the e-mail address already has an account. */
  AppUser create(NewAccount account, String rawPassword) {
    if (appUserRepository.existsByEmail(account.email())) {
      throw new BusinessRuleException("An account with this e-mail address already exists.");
    }
    AppUser user =
        new AppUser(
            account.fullName().trim(),
            account.email(),
            passwordEncoder.encode(rawPassword),
            account.role());
    user.setPhone(account.phone());
    user.setOrganizationId(account.organizationId());
    return appUserRepository.saveAndFlush(user);
  }
}
