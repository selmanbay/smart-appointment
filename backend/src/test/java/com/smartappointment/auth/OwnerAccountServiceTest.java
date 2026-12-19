package com.smartappointment.auth;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

import com.smartappointment.common.web.BusinessRuleException;
import java.util.List;
import java.util.Optional;
import org.junit.jupiter.api.Test;

class OwnerAccountServiceTest {

  private static final long ORGANIZATION_ID = 7L;

  private final AppUserRepository appUserRepository = mock(AppUserRepository.class);
  private final OwnerAccountService service =
      new OwnerAccountService(appUserRepository, mock(AccountInvitationService.class));

  @Test
  void theNewOwnerReplacesThePreviousOneWhoBecomesACustomer() {
    AppUser previous = owner();
    AppUser customer = new AppUser("Casey", "casey@example.com", "hash", UserRole.CUSTOMER);
    when(appUserRepository.findById(5L)).thenReturn(Optional.of(customer));
    when(appUserRepository.findByOrganizationIdAndRole(
            ORGANIZATION_ID, UserRole.ORGANIZATION_OWNER))
        .thenReturn(List.of(previous));

    service.assignOwner(5L, ORGANIZATION_ID);

    assertThat(customer.getRole()).isEqualTo(UserRole.ORGANIZATION_OWNER);
    assertThat(customer.getOrganizationId()).isEqualTo(ORGANIZATION_ID);
    assertThat(previous.getRole()).isEqualTo(UserRole.CUSTOMER);
    assertThat(previous.getOrganizationId()).isNull();
  }

  @Test
  void aStaffAccountCannotBecomeAnOwner() {
    AppUser staff = new AppUser("Sam", "sam@example.com", "hash", UserRole.STAFF);
    staff.setOrganizationId(ORGANIZATION_ID);
    when(appUserRepository.findById(6L)).thenReturn(Optional.of(staff));

    assertThatThrownBy(() -> service.assignOwner(6L, ORGANIZATION_ID))
        .isInstanceOf(BusinessRuleException.class);
    assertThat(staff.getRole()).isEqualTo(UserRole.STAFF);
  }

  @Test
  void assigningTheCurrentOwnerAgainChangesNothing() {
    AppUser current = owner();
    when(appUserRepository.findById(4L)).thenReturn(Optional.of(current));

    service.assignOwner(4L, ORGANIZATION_ID);

    assertThat(current.getRole()).isEqualTo(UserRole.ORGANIZATION_OWNER);
    assertThat(current.getOrganizationId()).isEqualTo(ORGANIZATION_ID);
  }

  private static AppUser owner() {
    AppUser owner =
        new AppUser("Olivia", "olivia@example.com", "hash", UserRole.ORGANIZATION_OWNER);
    owner.setOrganizationId(ORGANIZATION_ID);
    return owner;
  }
}
