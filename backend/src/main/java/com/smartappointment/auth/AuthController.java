package com.smartappointment.auth;

import com.smartappointment.auth.dto.AuthResponse;
import com.smartappointment.auth.dto.LoginRequest;
import com.smartappointment.auth.dto.RegisterRequest;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

/** Contract operations register, login and logout (api/openapi.yaml, ADR-0015). */
@RestController
@RequestMapping("/api/v1/auth")
public class AuthController {

  private static final String SET_COOKIE = "Set-Cookie";

  private final AuthService authService;
  private final RegistrationService registrationService;
  private final AccessTokenCookies accessTokenCookies;

  public AuthController(
      AuthService authService,
      RegistrationService registrationService,
      AccessTokenCookies accessTokenCookies) {
    this.authService = authService;
    this.registrationService = registrationService;
    this.accessTokenCookies = accessTokenCookies;
  }

  @PostMapping("/register")
  public ResponseEntity<AuthResponse> register(@Valid @RequestBody RegisterRequest request) {
    AuthResponse response = registrationService.register(request);
    return ResponseEntity.status(HttpStatus.CREATED)
        .header(SET_COOKIE, accessTokenCookies.signedIn(response))
        .body(response);
  }

  @PostMapping("/login")
  public ResponseEntity<AuthResponse> login(@Valid @RequestBody LoginRequest request) {
    AuthResponse response = authService.login(request);
    return ResponseEntity.ok()
        .header(SET_COOKIE, accessTokenCookies.signedIn(response))
        .body(response);
  }

  @PostMapping("/logout")
  public ResponseEntity<Void> logout() {
    return ResponseEntity.noContent().header(SET_COOKIE, accessTokenCookies.signedOut()).build();
  }
}
