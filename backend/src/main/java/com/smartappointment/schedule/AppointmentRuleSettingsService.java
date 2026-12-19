package com.smartappointment.schedule;

import com.smartappointment.catalog.CatalogService;
import com.smartappointment.common.security.CallerAccounts;
import com.smartappointment.common.web.ForbiddenException;
import com.smartappointment.schedule.dto.AppointmentRuleRequest;
import com.smartappointment.schedule.dto.AppointmentRuleResponse;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/** Contract operation setAppointmentRule (UC-12): the owner replaces a service's rule. */
@Service
public class AppointmentRuleSettingsService {

  private final AppointmentRuleRepository appointmentRuleRepository;
  private final CatalogService catalogService;
  private final CallerAccounts callerAccounts;

  AppointmentRuleSettingsService(
      AppointmentRuleRepository appointmentRuleRepository,
      CatalogService catalogService,
      CallerAccounts callerAccounts) {
    this.appointmentRuleRepository = appointmentRuleRepository;
    this.catalogService = catalogService;
    this.callerAccounts = callerAccounts;
  }

  /** 404 for a missing service, 403 unless the caller owns its organization. */
  @Transactional
  public AppointmentRuleResponse setAppointmentRule(
      Long serviceId, AppointmentRuleRequest request, Long callerUserId) {
    Long organizationId = catalogService.getService(serviceId).organizationId();
    if (!callerAccounts.find(callerUserId).isOwnerOf(organizationId)) {
      throw new ForbiddenException("Only the organization's owner can set booking rules.");
    }
    AppointmentRule rule =
        appointmentRuleRepository
            .findByServiceId(serviceId)
            .orElseGet(() -> new AppointmentRule(serviceId));
    rule.setMaxAdvanceDays(request.maxAdvanceDays());
    rule.setMinLeadHours(request.minLeadHours());
    rule.setCancelDeadlineHours(request.cancelDeadlineHours());
    rule.setMaxActivePerUser(request.maxActivePerUser());
    appointmentRuleRepository.save(rule);
    return new AppointmentRuleResponse(
        rule.getMaxAdvanceDays(),
        rule.getMinLeadHours(),
        rule.getCancelDeadlineHours(),
        rule.getMaxActivePerUser());
  }
}
