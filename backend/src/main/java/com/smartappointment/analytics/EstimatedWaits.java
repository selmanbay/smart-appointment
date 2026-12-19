package com.smartappointment.analytics;

import static java.util.stream.Collectors.groupingBy;

import com.smartappointment.booking.AppointmentStatus;
import com.smartappointment.booking.dto.AppointmentRecord;
import com.smartappointment.catalog.CatalogService;
import com.smartappointment.catalog.dto.ServiceResponse;
import com.smartappointment.estimation.ScheduledService;
import com.smartappointment.estimation.WaitingTimeEstimate;
import com.smartappointment.estimation.WaitingTimeEstimator;
import com.smartappointment.schedule.ScheduleLookupService;
import com.smartappointment.schedule.dto.WorkingPeriod;
import java.math.BigDecimal;
import java.time.Duration;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneId;
import java.util.Comparator;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;
import org.springframework.stereotype.Component;

/**
 * Replays SRS Eq. 4 over each staff member's past days as the system would have estimated them at
 * opening time: every appointment that was not cancelled is in the queue (a no-show was not known
 * yet), with its service's duration. The durations are today's learned values, since earlier ones
 * are not stored (ADR-0019).
 */
@Component
class EstimatedWaits {

  private static final int SECONDS_PER_MINUTE = 60;

  private final CatalogService catalogService;
  private final ScheduleLookupService scheduleLookupService;

  EstimatedWaits(CatalogService catalogService, ScheduleLookupService scheduleLookupService) {
    this.catalogService = catalogService;
    this.scheduleLookupService = scheduleLookupService;
  }

  /** The estimated wait of every appointment that was not cancelled, by appointment id. */
  Map<Long, Duration> byAppointment(
      List<AppointmentRecord> appointments, Map<Long, Integer> capacityByStaff, ZoneId zone) {
    List<AppointmentRecord> queued =
        appointments.stream()
            .filter(appointment -> appointment.status() != AppointmentStatus.CANCELLED)
            .toList();
    Map<Long, Duration> durationByService = durations(queued);
    Map<Long, Duration> waits = new HashMap<>();
    queued.stream()
        .collect(groupingBy(appointment -> new StaffDay(appointment, zone)))
        .forEach((day, dayAppointments) ->
            waits.putAll(
                replay(
                    day,
                    dayAppointments,
                    capacityByStaff.getOrDefault(day.staffId(), 1),
                    durationByService)));
    return waits;
  }

  private Map<Long, Duration> replay(
      StaffDay day,
      List<AppointmentRecord> dayAppointments,
      int capacity,
      Map<Long, Duration> durationByService) {
    List<AppointmentRecord> inStartOrder =
        dayAppointments.stream().sorted(Comparator.comparing(AppointmentRecord::start)).toList();
    List<ScheduledService> queue =
        inStartOrder.stream()
            .map(appointment ->
                new ScheduledService(
                    appointment.start(), durationByService.get(appointment.serviceId())))
            .toList();
    List<WaitingTimeEstimate> estimates =
        WaitingTimeEstimator.estimate(queue, capacity, opening(day, inStartOrder.get(0).start()));
    Map<Long, Duration> waits = new HashMap<>();
    for (int i = 0; i < inStartOrder.size(); i++) {
      waits.put(inStartOrder.get(i).appointmentId(), estimates.get(i).waitingTime());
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

  private Map<Long, Duration> durations(List<AppointmentRecord> appointments) {
    List<Long> serviceIds =
        appointments.stream().map(AppointmentRecord::serviceId).distinct().toList();
    return catalogService.findServices(serviceIds).stream()
        .collect(Collectors.toMap(ServiceResponse::serviceId, EstimatedWaits::duration));
  }

  /** SRS Eq. 3's learned duration, or the expected duration before any history (ADR-0017). */
  private static Duration duration(ServiceResponse service) {
    BigDecimal learned = service.learnedDurationMinutes();
    double minutes = learned == null ? service.expectedDurationMinutes() : learned.doubleValue();
    return Duration.ofSeconds(Math.round(minutes * SECONDS_PER_MINUTE));
  }

  /** One staff member's working day in the organization's time zone. */
  private record StaffDay(Long staffId, LocalDate date, ZoneId zone) {

    StaffDay(AppointmentRecord appointment, ZoneId zone) {
      this(appointment.staffId(), LocalDate.ofInstant(appointment.start(), zone), zone);
    }
  }
}
