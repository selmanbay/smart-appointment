package com.smartappointment.booking;

import com.smartappointment.auth.AccountService;
import com.smartappointment.auth.dto.AccountResponse;
import com.smartappointment.booking.dto.AppointmentResponse;
import com.smartappointment.booking.dto.TeamScheduleQuery;
import com.smartappointment.common.web.BadRequestException;
import com.smartappointment.common.web.ForbiddenException;
import com.smartappointment.organization.OrganizationService;
import java.time.LocalDate;
import java.time.ZoneId;
import java.util.List;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * Contract operation listOrganizationAppointments (UC-14): the team schedule of a day or a week, in
 * time order. Cancelled appointments are left out, as in the staff agenda.
 */
@Service
public class OrganizationAppointmentsService {

  /** The contract allows {@code to} at most 7 days after {@code from}. */
  private static final int MAX_DAYS_AFTER_FROM = 7;

  private final AppointmentRepository appointmentRepository;
  private final AppointmentViews appointmentViews;
  private final AccountService accountService;
  private final OrganizationService organizationService;

  OrganizationAppointmentsService(
      AppointmentRepository appointmentRepository,
      AppointmentViews appointmentViews,
      AccountService accountService,
      OrganizationService organizationService) {
    this.appointmentRepository = appointmentRepository;
    this.appointmentViews = appointmentViews;
    this.accountService = accountService;
    this.organizationService = organizationService;
  }

  /** {@code staffId} null lists everyone. 403 unless owner; 400 for a reversed or long period. */
  @Transactional(readOnly = true)
  public List<AppointmentResponse> list(
      Long organizationId, TeamScheduleQuery period, Long callerUserId) {
    AccountResponse viewer = accountService.currentAccount(callerUserId);
    if (!AccessRules.isOrganizationOwner(viewer, organizationId)) {
      throw new ForbiddenException("Only the organization's owner can see the team schedule.");
    }
    LocalDate from = period.from();
    LocalDate to = period.to();
    if (to.isBefore(from) || to.isAfter(from.plusDays(MAX_DAYS_AFTER_FROM))) {
      throw new BadRequestException("'to' must be between 'from' and 7 days after it.");
    }
    ZoneId zone = organizationService.getTimezone(organizationId);
    return appointmentRepository
        .findStartingBetween(
            organizationId,
            from.atStartOfDay(zone).toInstant(),
            to.plusDays(1).atStartOfDay(zone).toInstant())
        .stream()
        .filter(appointment -> appointment.getStatus() != AppointmentStatus.CANCELLED)
        .filter(appointment ->
            period.staffId() == null || period.staffId().equals(appointment.getStaffId()))
        .map(appointment -> appointmentViews.view(appointment, viewer))
        .toList();
  }
}
