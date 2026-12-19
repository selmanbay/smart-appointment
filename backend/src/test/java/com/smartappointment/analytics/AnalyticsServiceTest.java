package com.smartappointment.analytics;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;

import com.smartappointment.analytics.dto.AnalyticsResponse;
import com.smartappointment.auth.AccountService;
import com.smartappointment.auth.UserRole;
import com.smartappointment.auth.dto.AccountResponse;
import com.smartappointment.common.web.ForbiddenException;
import com.smartappointment.organization.OrganizationService;
import java.time.LocalDate;
import java.time.ZoneId;
import java.util.List;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

/** UC-15: only the organization's owner sees its analytics, for a valid period. */
@ExtendWith(MockitoExtension.class)
class AnalyticsServiceTest {

  private static final LocalDate FROM = LocalDate.of(2026, 12, 1);
  private static final LocalDate TO = LocalDate.of(2026, 12, 7);

  @Mock private AccountService accountService;
  @Mock private OrganizationService organizationService;
  @Mock private OrganizationWorkload organizationWorkload;
  @InjectMocks private AnalyticsService service;

  @Test
  void theOwnerGetsTheFiguresForThePeriodInTheOrganizationsZone() {
    AnalyticsResponse figures = new AnalyticsResponse(FROM, TO, null, List.of());
    when(accountService.currentAccount(2L)).thenReturn(account(UserRole.ORGANIZATION_OWNER, 1L));
    when(organizationService.getTimezone(1L)).thenReturn(ZoneId.of("Europe/Istanbul"));
    ArgumentCaptor<ReportingPeriod> period = ArgumentCaptor.forClass(ReportingPeriod.class);
    when(organizationWorkload.figures(any(), period.capture())).thenReturn(figures);

    assertThat(service.getAnalytics(1L, FROM, TO, 2L)).isSameAs(figures);
    assertThat(period.getValue().start().toString()).isEqualTo("2026-11-30T21:00:00Z");
  }

  @Test
  void staffAndOwnersOfOtherOrganizationsAreForbidden() {
    when(accountService.currentAccount(4L)).thenReturn(account(UserRole.STAFF, 1L));
    when(accountService.currentAccount(3L)).thenReturn(account(UserRole.ORGANIZATION_OWNER, 7L));

    assertThatThrownBy(() -> service.getAnalytics(1L, FROM, TO, 4L))
        .isInstanceOf(ForbiddenException.class);
    assertThatThrownBy(() -> service.getAnalytics(1L, FROM, TO, 3L))
        .isInstanceOf(ForbiddenException.class);
    verifyNoInteractions(organizationWorkload);
  }

  private static AccountResponse account(UserRole role, Long organizationId) {
    return new AccountResponse(9L, "Someone", "s@example.com", null, role, organizationId, null);
  }
}
