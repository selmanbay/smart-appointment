package com.smartappointment.auth;

import com.smartappointment.auth.dto.AccountResponse;
import com.smartappointment.catalog.StaffLookupService;
import com.smartappointment.common.security.Caller;
import com.smartappointment.common.security.CallerAccounts;
import com.smartappointment.common.web.ResourceNotFoundException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * Builds the account view (contract: Account) from a user and their staff record, and the {@link
 * Caller} that permission checks in other features use.
 */
@Service
public class AccountService implements CallerAccounts {

  private final AppUserRepository appUserRepository;
  private final StaffLookupService staffLookupService;

  public AccountService(
      AppUserRepository appUserRepository, StaffLookupService staffLookupService) {
    this.appUserRepository = appUserRepository;
    this.staffLookupService = staffLookupService;
  }

  @Transactional(readOnly = true)
  public AccountResponse currentAccount(Long userId) {
    return appUserRepository
        .findById(userId)
        .map(this::toAccount)
        .orElseThrow(() -> new ResourceNotFoundException("Account", userId));
  }

  @Override
  @Transactional(readOnly = true)
  public Caller find(Long userId) {
    AccountResponse account = currentAccount(userId);
    return new Caller(
        account.userId(), account.role().name(), account.organizationId(), account.staffId());
  }

  /** F7: the Android device that receives push notifications; a new token replaces the old one. */
  @Transactional
  public void updateDeviceToken(Long userId, String fcmToken) {
    appUserRepository
        .findById(userId)
        .orElseThrow(() -> new ResourceNotFoundException("Account", userId))
        .setFcmToken(fcmToken.trim());
  }

  AccountResponse toAccount(AppUser user) {
    Long staffId = staffLookupService.findStaffIdByUserId(user.getUserId()).orElse(null);
    return new AccountResponse(
        user.getUserId(),
        user.getFullName(),
        user.getEmail(),
        user.getPhone(),
        user.getRole(),
        user.getOrganizationId(),
        staffId);
  }
}
