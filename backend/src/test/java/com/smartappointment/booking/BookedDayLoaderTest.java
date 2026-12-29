package com.smartappointment.booking;

import static com.smartappointment.booking.SlotFixtures.ISTANBUL;
import static com.smartappointment.booking.SlotFixtures.MONDAY;
import static com.smartappointment.booking.SlotFixtures.NO_RULE;
import static com.smartappointment.booking.SlotFixtures.STAFF_ID;
import static com.smartappointment.booking.SlotFixtures.advising;
import static com.smartappointment.booking.SlotFixtures.localTime;
import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyLong;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.when;

import com.smartappointment.catalog.ServiceHistoryService;
import com.smartappointment.estimation.LearnedServices;
import java.time.Clock;
import java.time.Duration;
import java.util.List;
import java.util.Map;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

@ExtendWith(MockitoExtension.class)
class BookedDayLoaderTest {

  private static final long ADVISING = 1L;

  @Mock private AppointmentRepository appointmentRepository;
  @Mock private ServiceHistoryService serviceHistoryService;

  @Test
  void aBookingThatIsOverWithoutACheckInNoLongerDelaysAnybody() {
    Appointment missed = appointment(9, AppointmentStatus.BOOKED);
    Appointment waiting = appointment(9, AppointmentStatus.CHECKED_IN);
    Appointment upcoming = appointment(10, AppointmentStatus.BOOKED);
    when(appointmentRepository.findOverlapping(eq(STAFF_ID), any(), any(), any()))
        .thenReturn(List.of(missed, waiting, upcoming));
    when(serviceHistoryService.findLearnedServices(any()))
        .thenReturn(Map.of(ADVISING, LearnedServices.steady(30)));
    when(serviceHistoryService.isEstimateReady(anyLong())).thenReturn(true);

    BookedDay day =
        new BookedDayLoader(
                appointmentRepository,
                serviceHistoryService,
                Clock.fixed(localTime(MONDAY, 10, 15), ISTANBUL))
            .load(advising(1, NO_RULE), MONDAY);

    assertThat(day.holdingCapacity()).containsExactly(waiting, upcoming);
    assertThat(day.queue()).hasSize(2);
    assertThat(day.bookedCount()).isEqualTo(3);
  }

  private static Appointment appointment(int hour, AppointmentStatus status) {
    Appointment appointment = new Appointment(9L, STAFF_ID, ADVISING, localTime(MONDAY, hour, 0));
    appointment.setEndTime(appointment.getStartTime().plus(Duration.ofMinutes(30)));
    appointment.setStatus(status);
    return appointment;
  }
}
