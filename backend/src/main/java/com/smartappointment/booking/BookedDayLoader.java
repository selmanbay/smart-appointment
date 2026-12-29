package com.smartappointment.booking;

import static java.util.stream.Collectors.toSet;

import com.smartappointment.catalog.ServiceHistoryService;
import com.smartappointment.estimation.LearnedService;
import com.smartappointment.estimation.QueuedAppointment;
import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.time.LocalDate;
import java.util.List;
import java.util.Map;
import org.springframework.stereotype.Component;

/** Loads a {@link BookedDay}: the bookings and what their services have learned. */
@Component
class BookedDayLoader {

  private final AppointmentRepository appointmentRepository;
  private final ServiceHistoryService serviceHistoryService;
  private final Clock clock;

  BookedDayLoader(
      AppointmentRepository appointmentRepository,
      ServiceHistoryService serviceHistoryService,
      Clock clock) {
    this.appointmentRepository = appointmentRepository;
    this.serviceHistoryService = serviceHistoryService;
    this.clock = clock;
  }

  /** The day runs from midnight to midnight in the organization's time zone. */
  BookedDay load(BookingContext context, LocalDate date) {
    Instant dayStart = date.atStartOfDay(context.zone()).toInstant();
    Instant dayEnd = date.plusDays(1).atStartOfDay(context.zone()).toInstant();
    List<Appointment> booked =
        appointmentRepository.findOverlapping(
            context.staffId(), AppointmentStatus.NOT_CANCELLED, dayStart, dayEnd);
    List<Appointment> holdingCapacity =
        booked.stream().filter(appointment -> holdsCapacity(appointment, clock.instant())).toList();
    Map<Long, LearnedService> serviceById =
        serviceHistoryService.findLearnedServices(
            holdingCapacity.stream().map(Appointment::getServiceId).collect(toSet()));
    List<QueuedAppointment> queue =
        holdingCapacity.stream()
            .map(appointment -> toQueued(appointment, serviceById.get(appointment.getServiceId())))
            .toList();
    boolean isEstimateReady = serviceHistoryService.isEstimateReady(context.service().serviceId());
    return new BookedDay(holdingCapacity, queue, booked.size(), isEstimateReady);
  }

  /** A booking whose time is over although nobody checked in is a visit that did not happen. */
  private static boolean holdsCapacity(Appointment appointment, Instant now) {
    boolean isMissed =
        appointment.getStatus() == AppointmentStatus.BOOKED
            && !appointment.getEndTime().isAfter(now);
    return !isMissed && AppointmentStatus.HOLDING_CAPACITY.contains(appointment.getStatus());
  }

  private QueuedAppointment toQueued(Appointment appointment, LearnedService service) {
    return switch (appointment.getStatus()) {
      case IN_SERVICE ->
          QueuedAppointment.inService(
              appointment.getStartTime(),
              service,
              Duration.between(appointment.getServiceStartAt(), clock.instant()));
      case CHECKED_IN -> QueuedAppointment.arrived(appointment.getStartTime(), service);
      default -> QueuedAppointment.expected(appointment.getStartTime(), service);
    };
  }
}
