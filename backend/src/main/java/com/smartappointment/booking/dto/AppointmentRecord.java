package com.smartappointment.booking.dto;

import com.smartappointment.booking.AppointmentStatus;
import java.time.Instant;

/**
 * The stored facts of one appointment that workload figures need (F10): its staff member, status,
 * service, scheduled time and the recorded check-in, service start and service end.
 */
public record AppointmentRecord(
    Long appointmentId,
    Long staffId,
    Long serviceId,
    AppointmentStatus status,
    Instant start,
    Instant end,
    Instant checkedInAt,
    Instant serviceStartAt,
    Instant serviceEndAt) {}
