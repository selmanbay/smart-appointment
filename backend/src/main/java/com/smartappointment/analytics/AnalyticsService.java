package com.smartappointment.analytics;

import com.smartappointment.analytics.dto.AnalyticsResponse;
import com.smartappointment.auth.AccountService;
import com.smartappointment.common.web.ForbiddenException;
import com.smartappointment.organization.OrganizationService;
import java.time.LocalDate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * Contract operation getAnalytics (F10, UC-15): booked, completed, cancelled and no-show counts,
 * their rates, the measured waiting time, occupancy (Eq. 2) and the mean rating, for the whole
 * organization and per staff member. An appointment belongs to the day it is scheduled to start, in
 * the organization's time zone.
 */
@Service
public class AnalyticsService {

  private final AccountService accountService;
  private final OrganizationService organizationService;
  private final OrganizationWorkload organizationWorkload;

  AnalyticsService(
      AccountService accountService,
      OrganizationService organizationService,
      OrganizationWorkload organizationWorkload) {
    this.accountService = accountService;
    this.organizationService = organizationService;
    this.organizationWorkload = organizationWorkload;
  }

  /** 403 unless the caller owns the organization; 400 for a reversed or too long period. */
  @Transactional(readOnly = true)
  public AnalyticsResponse getAnalytics(
      Long organizationId, LocalDate from, LocalDate to, Long callerUserId) {
    if (!accountService.currentAccount(callerUserId).isOwnerOf(organizationId)) {
      throw new ForbiddenException("Only the organization's owner can see its analytics.");
    }
    ReportingPeriod period =
        ReportingPeriod.between(from, to, organizationService.getTimezone(organizationId));
    return organizationWorkload.figures(organizationId, period);
  }
}
