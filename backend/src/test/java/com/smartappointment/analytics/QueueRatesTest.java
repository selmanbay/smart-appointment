package com.smartappointment.analytics;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.within;

import com.smartappointment.booking.AppointmentStatus;
import com.smartappointment.booking.dto.AppointmentRecord;
import java.time.Duration;
import java.time.Instant;
import java.util.List;
import org.junit.jupiter.api.Test;

/** Lambda and mu, worked by hand. */
class QueueRatesTest {

  private static final Instant NINE = Instant.parse("2026-12-01T07:00:00Z");

  @Test
  void lambdaCountsTheCustomersWhoCamePerWorkingHour() {
    // Ten booked, one cancelled, one no-show: eight customers in five hours.
    List<AppointmentRecord> appointments =
        List.of(
            served(20),
            served(20),
            served(20),
            served(20),
            served(20),
            served(20),
            served(20),
            unserved(AppointmentStatus.BOOKED),
            unserved(AppointmentStatus.CANCELLED),
            unserved(AppointmentStatus.NO_SHOW));

    assertThat(QueueRates.arrivalsPerHour(appointments, Duration.ofHours(5)))
        .isCloseTo(1.6, within(1e-9));
    assertThat(QueueRates.arrivalsPerHour(appointments, Duration.ZERO)).isNull();
  }

  @Test
  void muIsAnHourOverTheMeanServiceTime() {
    // 20 and 40 minutes average to 30, so two customers per hour.
    List<AppointmentRecord> appointments =
        List.of(served(20), served(40), unserved(AppointmentStatus.NO_SHOW));

    assertThat(QueueRates.servicesPerHour(appointments)).isCloseTo(2.0, within(1e-9));
    assertThat(QueueRates.servicesPerHour(List.of(unserved(AppointmentStatus.BOOKED)))).isNull();
  }

  private static AppointmentRecord served(int serviceMinutes) {
    // The customer waited ten minutes, which must not count as service time.
    Instant serviceStart = NINE.plus(Duration.ofMinutes(10));
    return appointment(
        AppointmentStatus.COMPLETED,
        serviceStart,
        serviceStart.plus(Duration.ofMinutes(serviceMinutes)));
  }

  private static AppointmentRecord unserved(AppointmentStatus status) {
    return appointment(status, null, null);
  }

  private static AppointmentRecord appointment(
      AppointmentStatus status, Instant serviceStart, Instant serviceEnd) {
    return new AppointmentRecord(
        1L,
        1L,
        1L,
        status,
        NINE,
        NINE.plus(Duration.ofMinutes(30)),
        NINE,
        serviceStart,
        serviceEnd);
  }
}
