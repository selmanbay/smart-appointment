package com.smartappointment.booking;

import com.smartappointment.booking.dto.AppointmentResponse;
import com.smartappointment.catalog.ServiceHistoryService;
import java.time.Clock;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * Contract operation changeAppointmentStatus (UC-8, SDD Sequence 3). One transaction records the
 * status, its server time and what the visit teaches about the service: its duration on completion
 * (Eq. 3) or a no-show, so the next waiting estimate already uses it.
 */
@Service
public class AppointmentStatusService {

  private final AppointmentChangeLoader appointmentChangeLoader;
  private final ServiceHistoryService serviceHistoryService;
  private final AppointmentResponseMapper appointmentResponseMapper;
  private final Clock clock;

  AppointmentStatusService(
      AppointmentChangeLoader appointmentChangeLoader,
      ServiceHistoryService serviceHistoryService,
      AppointmentResponseMapper appointmentResponseMapper,
      Clock clock) {
    this.appointmentChangeLoader = appointmentChangeLoader;
    this.serviceHistoryService = serviceHistoryService;
    this.appointmentResponseMapper = appointmentResponseMapper;
    this.clock = clock;
  }

  /**
   * Only the appointment's staff member or the organization's owner (403 otherwise); a change SRS
   * 2.5 does not allow answers 409 INVALID_STATUS and changes nothing.
   */
  @Transactional
  public AppointmentResponse changeStatus(
      Long appointmentId, Long callerUserId, AppointmentStatus newStatus) {
    AppointmentChange change = appointmentChangeLoader.load(appointmentId, callerUserId);
    change.requireStaffOrOwner();
    Appointment appointment = change.appointment();
    StatusTransition transition =
        StatusTransition.find(appointment.getStatus(), newStatus)
            .orElseThrow(BookingProblem.INVALID_STATUS::exception);
    transition.apply(appointment, clock.instant());
    learnFrom(appointment);
    return appointmentResponseMapper.toResponse(
        appointment, change.context(), null, change.caller());
  }

  private void learnFrom(Appointment appointment) {
    if (appointment.getStatus() == AppointmentStatus.COMPLETED) {
      serviceHistoryService.recordCompletion(
          appointment.getServiceId(), appointment.measuredServiceDuration());
    } else if (appointment.getStatus() == AppointmentStatus.NO_SHOW) {
      serviceHistoryService.recordNoShow(appointment.getServiceId());
    }
  }
}
