package com.smartappointment.analytics;

import static java.util.stream.Collectors.groupingBy;
import static java.util.stream.Collectors.toSet;

import com.smartappointment.booking.AppointmentStatus;
import com.smartappointment.booking.dto.AppointmentRecord;
import com.smartappointment.catalog.ServiceHistoryService;
import com.smartappointment.estimation.DayWaits;
import com.smartappointment.estimation.LearnedService;
import com.smartappointment.estimation.QueuedAppointment;
import com.smartappointment.schedule.ScheduleLookupService;
import com.smartappointment.schedule.dto.WorkingPeriod;
import java.time.Duration;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneId;
import java.util.Comparator;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import org.springframework.stereotype.Component;

/**
 * Replays SRS Eq. 4 over each staff member's past days as the system would have estimated them at
 * opening time: every appointment that was not cancelled is in the queue (a no-show was not known
 * yet), with what its service has learned until today, since earlier values are not stored
 * (ADR-0019). It is the same calculation that customers see (ADR-0023).
 */
@Component
class EstimatedWaits {

  private final ServiceHistoryService serviceHistoryService;
  private final ScheduleLookupService scheduleLookupService;

  EstimatedWaits(
      ServiceHistoryService serviceHistoryService, ScheduleLookupService scheduleLookupService) {
    this.serviceHistoryService = serviceHistoryService;
    this.scheduleLookupService = scheduleLookupService;
  }

  /** The estimated wait of every appointment that was not cancelled, by appointment id. */
  Map<Long, Duration> byAppointment(
      List<AppointmentRecord> appointments, Map<Long, Integer> capacityByStaff, ZoneId zone) {
    List<AppointmentRecord> queued =
        appointments.stream()
            .filter(appointment -> appointment.status() != AppointmentStatus.CANCELLED)
            .toList();
    Map<Long, LearnedService> serviceById =
        serviceHistoryService.findLearnedServices(
            queued.stream().map(AppointmentRecord::serviceId).collect(toSet()));
    Map<Long, Duration> waits = new HashMap<>();
    queued.stream()
        .collect(groupingBy(appointment -> new StaffDay(appointment, zone)))
        .forEach((day, dayAppointments) ->
            waits.putAll(
                replay(
                    day,
                    dayAppointments,
                    capacityByStaff.getOrDefault(day.staffId(), 1),
                    serviceById)));
    return waits;
  }

  private Map<Long, Duration> replay(
      StaffDay day,
      List<AppointmentRecord> dayAppointments,
      int capacity,
      Map<Long, LearnedService> serviceById) {
    List<AppointmentRecord> inStartOrder =
        dayAppointments.stream().sorted(Comparator.comparing(AppointmentRecord::start)).toList();
    List<QueuedAppointment> queue =
        inStartOrder.stream()
            .map(appointment ->
                QueuedAppointment.expected(
                    appointment.start(), serviceById.get(appointment.serviceId())))
            .toList();
    DayWaits dayWaits =
        DayWaits.forQueue(queue, capacity, opening(day, inStartOrder.getFirst().start()));
    Map<Long, Duration> waits = new HashMap<>();
    for (int i = 0; i < inStartOrder.size(); i++) {
      waits.put(inStartOrder.get(i).appointmentId(), dayWaits.waitOf(i));
    }
    return waits;
  }

  /** F_0 of Eq. 4: the day's first working period, or the first appointment on a day off. */
  private Instant opening(StaffDay day, Instant firstStart) {
    return scheduleLookupService
        .findWorkingPeriods(day.staffId(), day.date().getDayOfWeek())
        .stream()
        .map(WorkingPeriod::start)
        .min(Comparator.naturalOrder())
        .map(start -> day.date().atTime(start).atZone(day.zone()).toInstant())
        .orElse(firstStart);
  }

  /** One staff member's working day in the organization's time zone. */
  private record StaffDay(Long staffId, LocalDate date, ZoneId zone) {

    StaffDay(AppointmentRecord appointment, ZoneId zone) {
      this(appointment.staffId(), LocalDate.ofInstant(appointment.start(), zone), zone);
    }
  }
}
