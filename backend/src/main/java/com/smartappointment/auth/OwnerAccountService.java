package com.smartappointment.auth;

import com.smartappointment.common.web.BusinessRuleException;
import com.smartappointment.common.web.ResourceNotFoundException;
import com.smartappointment.organization.OwnerAccounts;
import java.util.Collection;
import java.util.Map;
import java.util.Objects;
import java.util.stream.Collectors;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/** The owner accounts of organizations, for the system admin's operations (UC-16, ADR-0020). */
@Service
public class OwnerAccountService implements OwnerAccounts {

  private final AppUserRepository appUserRepository;
  private final AccountInvitationService accountInvitationService;

  OwnerAccountService(
      AppUserRepository appUserRepository, AccountInvitationService accountInvitationService) {
    this.appUserRepository = appUserRepository;
    this.accountInvitationService = accountInvitationService;
  }

  @Override
  @Transactional
  public Long createOwnerAccount(String fullName, String email, Long organizationId) {
    return accountInvitationService.invite(
        fullName, email, UserRole.ORGANIZATION_OWNER, organizationId);
  }

  @Override
  @Transactional
  public void assignOwner(Long userId, Long organizationId) {
    AppUser newOwner =
        appUserRepository
            .findById(userId)
            .orElseThrow(() -> new ResourceNotFoundException("Account", userId));
    if (isOwnerOf(newOwner, organizationId)) {
      return;
    }
    if (newOwner.getRole() != UserRole.CUSTOMER) {
      throw new BusinessRuleException("Only a customer account can become an owner.");
    }
    for (AppUser previousOwner :
        appUserRepository.findByOrganizationIdAndRole(
            organizationId, UserRole.ORGANIZATION_OWNER)) {
      previousOwner.setRole(UserRole.CUSTOMER);
      previousOwner.setOrganizationId(null);
    }
    newOwner.setRole(UserRole.ORGANIZATION_OWNER);
    newOwner.setOrganizationId(organizationId);
  }

  @Override
  @Transactional(readOnly = true)
  public Map<Long, String> findOwnerNames(Collection<Long> organizationIds) {
    return appUserRepository
        .findByOrganizationIdInAndRole(organizationIds, UserRole.ORGANIZATION_OWNER)
        .stream()
        .collect(
            Collectors.toMap(
                AppUser::getOrganizationId, AppUser::getFullName, (first, second) -> first));
  }

  private static boolean isOwnerOf(AppUser user, Long organizationId) {
    return user.getRole() == UserRole.ORGANIZATION_OWNER
        && Objects.equals(user.getOrganizationId(), organizationId);
  }
}
