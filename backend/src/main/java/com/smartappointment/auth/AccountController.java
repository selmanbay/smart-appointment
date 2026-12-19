package com.smartappointment.auth;

import com.smartappointment.auth.dto.AccountResponse;
import com.smartappointment.auth.dto.DeviceTokenRequest;
import jakarta.validation.Valid;
import java.security.Principal;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

/**
 * Contract operations getCurrentAccount and updateDeviceToken. The principal name is the token
 * subject (user id).
 */
@RestController
public class AccountController {

  private final AccountService accountService;

  public AccountController(AccountService accountService) {
    this.accountService = accountService;
  }

  @GetMapping("/api/v1/me")
  public AccountResponse getCurrentAccount(Principal principal) {
    return accountService.currentAccount(Long.valueOf(principal.getName()));
  }

  @PutMapping("/api/v1/me/device-token")
  @ResponseStatus(HttpStatus.NO_CONTENT)
  public void updateDeviceToken(
      @Valid @RequestBody DeviceTokenRequest request, Principal principal) {
    accountService.updateDeviceToken(Long.valueOf(principal.getName()), request.fcmToken());
  }
}
