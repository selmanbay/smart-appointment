package com.smartappointment.auth;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import com.smartappointment.TestTokens;
import com.smartappointment.auth.dto.AuthResponse;
import com.smartappointment.auth.dto.RegisterRequest;
import com.smartappointment.catalog.StaffLookupService;
import com.smartappointment.common.web.BusinessRuleException;
import java.time.Clock;
import java.util.Optional;
import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;
import org.springframework.security.crypto.factory.PasswordEncoderFactories;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.util.ReflectionTestUtils;

class RegistrationServiceTest {

  private static final String PASSWORD = "correct-horse-battery";

  private final AppUserRepository appUserRepository = mock(AppUserRepository.class);
  private final StaffLookupService staffLookupService = mock(StaffLookupService.class);
  private final PasswordEncoder passwordEncoder =
      PasswordEncoderFactories.createDelegatingPasswordEncoder();
  private final RegistrationService registrationService =
      new RegistrationService(
          new NewAccounts(appUserRepository, passwordEncoder),
          new SignIns(
              new AccountService(appUserRepository, staffLookupService),
              TestTokens.issuer(Clock.systemUTC())));

  @Test
  void createsASignedInCustomerWithAHashedPasswordAndALowerCaseEmail() {
    when(staffLookupService.findStaffIdByUserId(any())).thenReturn(Optional.empty());
    when(appUserRepository.saveAndFlush(any()))
        .thenAnswer(invocation -> withId(invocation.getArgument(0)));

    AuthResponse response =
        registrationService.register(
            new RegisterRequest(" Lena Fischer ", " Lena.Fischer@Example.com ", " ", PASSWORD));

    ArgumentCaptor<AppUser> saved = ArgumentCaptor.forClass(AppUser.class);
    verify(appUserRepository).saveAndFlush(saved.capture());
    assertThat(saved.getValue().getEmail()).isEqualTo("lena.fischer@example.com");
    assertThat(saved.getValue().getFullName()).isEqualTo("Lena Fischer");
    assertThat(saved.getValue().getPhone()).isNull();
    assertThat(saved.getValue().getRole()).isEqualTo(UserRole.CUSTOMER);
    assertThat(saved.getValue().getOrganizationId()).isNull();
    assertThat(passwordEncoder.matches(PASSWORD, saved.getValue().getPasswordHash())).isTrue();
    assertThat(response.account().role()).isEqualTo(UserRole.CUSTOMER);
    assertThat(TestTokens.decoder().decode(response.accessToken()).getSubject()).isEqualTo("41");
  }

  @Test
  void refusesAnEmailThatAlreadyHasAnAccount() {
    when(appUserRepository.existsByEmail("alex.morgan@example.com")).thenReturn(true);

    assertThatThrownBy(() ->
            registrationService.register(
                new RegisterRequest("Alex", "alex.morgan@example.com", null, PASSWORD)))
        .isInstanceOf(BusinessRuleException.class);
    verify(appUserRepository, never()).saveAndFlush(any());
  }

  private static AppUser withId(AppUser user) {
    ReflectionTestUtils.setField(user, "userId", 41L);
    return user;
  }
}
