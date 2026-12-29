package com.smartappointment.booking;

import com.smartappointment.booking.dto.AppointmentRecord;
import com.smartappointment.booking.dto.MeasuredDuration;
import java.time.Duration;
import java.time.Instant;
import java.util.Comparator;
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

  /**
   * How long the organization's completed appointments that started in [from, until) really took.
   * One staff member's appointments follow each other in start order, since a slow day carries over
   * from one appointment to the next.
   */
  @Transactional(readOnly = true)
  public List<MeasuredDuration> findMeasuredDurations(
      Long organizationId, Instant from, Instant until) {
    return appointmentRepository.findStartingBetween(organizationId, from, until).stream()
        .filter(appointment -> appointment.getStatus() == AppointmentStatus.COMPLETED)
        .filter(appointment -> appointment.getServiceStartAt() != null)
        .filter(appointment -> appointment.getServiceEndAt() != null)
        .sorted(Comparator.comparing(Appointment::getStaffId))
        .map(AppointmentRecordService::toMeasuredDuration)
        .toList();
  }

  private static MeasuredDuration toMeasuredDuration(Appointment appointment) {
    return new MeasuredDuration(
        appointment.getServiceId(),
        Duration.between(appointment.getServiceStartAt(), appointment.getServiceEndAt()));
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
        appointment.getServiceStartAt(),
        appointment.getServiceEndAt());
  }
}
