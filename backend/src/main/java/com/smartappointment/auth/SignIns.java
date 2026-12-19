package com.smartappointment.auth;

import com.smartappointment.auth.dto.AccountResponse;
import com.smartappointment.auth.dto.AuthResponse;
import org.springframework.stereotype.Component;

/** The response of a successful sign-in or sign-up: a new access token and the account. */
@Component
class SignIns {

  private final AccountService accountService;
  private final AccessTokenService accessTokenService;

  SignIns(AccountService accountService, AccessTokenService accessTokenService) {
    this.accountService = accountService;
    this.accessTokenService = accessTokenService;
  }

  AuthResponse signedIn(AppUser user) {
    AccountResponse account = accountService.toAccount(user);
    AccessToken token = accessTokenService.issue(account);
    return new AuthResponse(
        token.value(), AuthResponse.BEARER, token.lifetime().toSeconds(), account);
  }
}
