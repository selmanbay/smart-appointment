package com.smartappointment.auth.dto;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import java.util.Locale;

/** Body of POST /api/v1/auth/register (contract: RegisterRequest, UC-1). */
public record RegisterRequest(
    @NotBlank @Size(max = 200) String fullName,
    @NotBlank @Email @Size(max = 320) String email,
    @Size(max = 32) String phone,
    @NotBlank @Size(min = 10, max = 128) String password) {

  /** E-mail addresses are stored in lower case. */
  public String normalizedEmail() {
    return email.trim().toLowerCase(Locale.ROOT);
  }
}
