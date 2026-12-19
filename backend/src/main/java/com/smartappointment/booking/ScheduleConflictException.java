package com.smartappointment.booking;

import com.smartappointment.booking.dto.AppointmentResponse;
import com.smartappointment.common.web.BusinessRuleException;
import java.util.List;
import java.util.Map;

/**
 * 409 for new working hours that leave booked appointments out (contract: ScheduleConflictProblem).
 * Nothing changes; the staff member asks the owner instead (UC-10).
 */
class ScheduleConflictException extends BusinessRuleException {

  private final List<AppointmentResponse> conflictingAppointments;

  ScheduleConflictException(List<AppointmentResponse> conflictingAppointments) {
    super(
        null,
        "Working hours conflict with bookings",
        "Booked appointments fall outside the new hours. Submit a schedule change request.");
    this.conflictingAppointments = conflictingAppointments;
  }

  @Override
  public Map<String, Object> getProperties() {
    return Map.of("conflictingAppointments", conflictingAppointments);
  }
}
