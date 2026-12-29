package com.smartappointment.booking;

import com.smartappointment.estimation.DayWaits;
import com.smartappointment.estimation.QueuedAppointment;
import java.time.Instant;
import java.util.ArrayList;
import java.util.List;

/**
 * A staff member's day: the appointments that still hold capacity, in start order, and the same
 * ones as Eq. 4 sees them ({@code queue}); how many appointments the day has, cancelled ones not
 * counted (the workload "x of y slots booked"); and whether the service being booked has learned
 * enough for an estimate.
 */
record BookedDay(
    List<Appointment> holdingCapacity,
    List<QueuedAppointment> queue,
    int bookedCount,
    boolean isEstimateReady) {

  int countOverlapping(Slot slot) {
    return (int)
        holdingCapacity.stream()
            .filter(
                appointment -> slot.overlaps(appointment.getStartTime(), appointment.getEndTime()))
            .count();
  }

  DayEstimates estimates(int capacity, List<Slot> dayGrid, Instant now) {
    return new DayEstimates(
        DayWaits.forQueue(queue, capacity, firstPossibleStart(dayGrid, now)), isEstimateReady);
  }

  /** The day as if the appointment were not booked: a reschedule does not compete with itself. */
  BookedDay without(Long appointmentId) {
    List<Appointment> keptAppointments = new ArrayList<>();
    List<QueuedAppointment> keptQueue = new ArrayList<>();
    for (int i = 0; i < holdingCapacity.size(); i++) {
      if (!appointmentId.equals(holdingCapacity.get(i).getAppointmentId())) {
        keptAppointments.add(holdingCapacity.get(i));
        keptQueue.add(queue.get(i));
      }
    }
    int removed = holdingCapacity.size() - keptAppointments.size();
    return new BookedDay(keptAppointments, keptQueue, bookedCount - removed, isEstimateReady);
  }

  /** SRS Eq. 4: F_0 is the current time today and the opening time on a later day. */
  private static Instant firstPossibleStart(List<Slot> dayGrid, Instant now) {
    boolean isBeforeOpening = !dayGrid.isEmpty() && now.isBefore(dayGrid.getFirst().start());
    return isBeforeOpening ? dayGrid.getFirst().start() : now;
  }
}
