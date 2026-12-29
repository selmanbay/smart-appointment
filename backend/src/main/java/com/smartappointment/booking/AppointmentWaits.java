package com.smartappointment.booking;

import java.time.Clock;
import java.time.LocalDate;
import org.springframework.stereotype.Component;

/**
 * The estimated wait of a booked appointment (SRS Eq. 4) over its staff member's day as it is now:
 * the appointments that still hold capacity run in start order from F_0 (now today, the opening
 * time on a later day).
 */
@Component
class AppointmentWaits {

  private final BookedDayLoader bookedDayLoader;
  private final Clock clock;

  AppointmentWaits(BookedDayLoader bookedDayLoader, Clock clock) {
    this.bookedDayLoader = bookedDayLoader;
    this.clock = clock;
  }

  /**
   * Null when the appointment is not waiting (in service, finished, cancelled, or over without a
   * check-in), or its service has too few completed appointments for an estimate.
   */
  Long estimatedWaitMinutes(Appointment appointment, BookingContext context) {
    if (!appointment.getStatus().isWaitingForService()) {
      return null;
    }
    LocalDate date = LocalDate.ofInstant(appointment.getStartTime(), context.zone());
    BookedDay day = bookedDayLoader.load(context, date);
    DayEstimates estimates =
        day.estimates(context.capacity(), SlotGenerator.generate(context, date), clock.instant());
    for (int i = 0; i < day.holdingCapacity().size(); i++) {
      if (day.holdingCapacity().get(i).getAppointmentId().equals(appointment.getAppointmentId())) {
        return estimates.minutesOf(i);
      }
    }
    return null;
  }
}
