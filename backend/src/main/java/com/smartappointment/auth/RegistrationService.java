package com.smartappointment.auth;

import com.smartappointment.auth.dto.AuthResponse;
import com.smartappointment.auth.dto.RegisterRequest;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/** Contract operation register (F1, UC-1): customers sign up themselves and are signed in. */
@Service
public class RegistrationService {

  private final NewAccounts newAccounts;
  private final SignIns signIns;

  RegistrationService(NewAccounts newAccounts, SignIns signIns) {
    this.newAccounts = newAccounts;
    this.signIns = signIns;
  }

  /** A CUSTOMER account; 409 when the e-mail address already has an account. */
  @Transactional
  public AuthResponse register(RegisterRequest request) {
    NewAccount account =
        new NewAccount(
            request.fullName(),
            request.normalizedEmail(),
            blankToNull(request.phone()),
            UserRole.CUSTOMER,
            null);
    return signIns.signedIn(newAccounts.create(account, request.password()));
  }

  private static String blankToNull(String text) {
    return text == null || text.isBlank() ? null : text.trim();
  }
}
