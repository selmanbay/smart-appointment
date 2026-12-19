package com.smartappointment.schedule;

import com.smartappointment.schedule.dto.AppointmentRuleRequest;
import com.smartappointment.schedule.dto.AppointmentRuleResponse;
import jakarta.validation.Valid;
import java.security.Principal;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RestController;

/** Contract operation setAppointmentRule. The principal name is the token subject (user id). */
@RestController
public class AppointmentRuleController {

  private final AppointmentRuleSettingsService appointmentRuleSettingsService;

  public AppointmentRuleController(AppointmentRuleSettingsService appointmentRuleSettingsService) {
    this.appointmentRuleSettingsService = appointmentRuleSettingsService;
  }

  @PutMapping("/api/v1/services/{serviceId}/rule")
  public AppointmentRuleResponse setAppointmentRule(
      @PathVariable Long serviceId,
      @Valid @RequestBody AppointmentRuleRequest request,
      Principal principal) {
    return appointmentRuleSettingsService.setAppointmentRule(
        serviceId, request, Long.valueOf(principal.getName()));
  }
}
