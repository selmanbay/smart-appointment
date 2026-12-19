package com.smartappointment.booking;

import com.smartappointment.booking.dto.AppointmentResponse;
import com.smartappointment.booking.dto.TeamScheduleQuery;
import jakarta.validation.Valid;
import java.security.Principal;
import java.util.List;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RestController;

/** Contract operation listOrganizationAppointments. The principal is the user id. */
@RestController
public class OrganizationAppointmentsController {

  private final OrganizationAppointmentsService organizationAppointmentsService;

  public OrganizationAppointmentsController(
      OrganizationAppointmentsService organizationAppointmentsService) {
    this.organizationAppointmentsService = organizationAppointmentsService;
  }

  @GetMapping("/api/v1/organizations/{organizationId}/appointments")
  public List<AppointmentResponse> listOrganizationAppointments(
      @PathVariable Long organizationId, @Valid TeamScheduleQuery query, Principal principal) {
    return organizationAppointmentsService.list(
        organizationId, query, Long.valueOf(principal.getName()));
  }
}
