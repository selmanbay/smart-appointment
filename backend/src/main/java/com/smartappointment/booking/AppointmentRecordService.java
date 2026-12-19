package com.smartappointment.booking;

import com.smartappointment.booking.dto.AppointmentRecord;
import java.time.Instant;
import java.util.List;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/** Lets analytics read stored appointments without touching the booking repository (F10). */
@Service
public class AppointmentRecordService {

  private final AppointmentRepository appointmentRepository;

  AppointmentRecordService(AppointmentRepository appointmentRepository) {
    this.appointmentRepository = appointmentRepository;
  }

  /** The organization's appointments that start in [from, until), in start order. */
  @Transactional(readOnly = true)
  public List<AppointmentRecord> findStartingBetween(
      Long organizationId, Instant from, Instant until) {
    return appointmentRepository.findStartingBetween(organizationId, from, until).stream()
        .map(AppointmentRecordService::toRecord)
        .toList();
  }

  private static AppointmentRecord toRecord(Appointment appointment) {
    return new AppointmentRecord(
        appointment.getAppointmentId(),
        appointment.getStaffId(),
        appointment.getServiceId(),
        appointment.getStatus(),
        appointment.getStartTime(),
        appointment.getEndTime(),
        appointment.getCheckedInAt(),
        appointment.getServiceStartAt());
  }
}
