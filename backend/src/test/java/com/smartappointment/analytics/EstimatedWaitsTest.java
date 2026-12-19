package com.smartappointment.analytics;

import static com.smartappointment.booking.AppointmentStatus.BOOKED;
import static com.smartappointment.booking.AppointmentStatus.CANCELLED;
import static com.smartappointment.booking.AppointmentStatus.COMPLETED;
import static com.smartappointment.booking.AppointmentStatus.NO_SHOW;
import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyLong;
import static org.mockito.Mockito.when;

import com.smartappointment.booking.AppointmentStatus;
import com.smartappointment.booking.dto.AppointmentRecord;
import com.smartappointment.catalog.CatalogService;
import com.smartappointment.catalog.dto.ServiceResponse;
import com.smartappointment.schedule.ScheduleLookupService;
import com.smartappointment.schedule.dto.WorkingPeriod;
import java.math.BigDecimal;
import java.time.DayOfWeek;
import java.time.Duration;
import java.time.Instant;
import java.time.LocalTime;
import java.time.ZoneId;
import java.util.List;
import java.util.Map;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.mockito.junit.jupiter.MockitoSettings;
import org.mockito.quality.Strictness;

/** SRS Eq. 4 replayed over a past day as it was known at opening time. */
@ExtendWith(MockitoExtension.class)
@MockitoSettings(strictness = Strictness.LENIENT)
class EstimatedWaitsTest {

  private static final ZoneId UTC = ZoneId.of("UTC");
  // Tuesday 1 December 2026, the staff member opens at 09:00.
  private static final Instant NINE = Instant.parse("2026-12-01T09:00:00Z");
  private static final long ADVISING = 7L;

  @Mock private CatalogService catalogService;
  @Mock private ScheduleLookupService scheduleLookupService;

  private EstimatedWaits estimatedWaits;

  @BeforeEach
  void givenA30MinuteSlotGridWithA40MinuteLearnedDuration() {
    when(catalogService.findServices(any()))
        .thenReturn(
            List.of(
                new ServiceResponse(
                    ADVISING, 1L, "Advising", null, 30, new BigDecimal("40.0"), 0, true)));
    when(scheduleLookupService.findWorkingPeriods(anyLong(), any(DayOfWeek.class)))
        .thenReturn(List.of(new WorkingPeriod(LocalTime.of(9, 0), LocalTime.of(16, 0))));
    estimatedWaits = new EstimatedWaits(catalogService, scheduleLookupService);
  }

  @Test
  void eachAppointmentWaitsForThePreviousLearnedDuration() {
    List<AppointmentRecord> day =
        List.of(
            appointment(1L, COMPLETED, 0),
            appointment(2L, NO_SHOW, 30),
            appointment(3L, COMPLETED, 60));

    Map<Long, Duration> waits = estimatedWaits.byAppointment(day, Map.of(1L, 1), UTC);

    // Starts 09:00, 09:40, 10:20 against slots at 09:00, 09:30, 10:00.
    assertThat(waits)
        .containsEntry(1L, Duration.ZERO)
        .containsEntry(2L, Duration.ofMinutes(10))
        .containsEntry(3L, Duration.ofMinutes(20));
  }

  @Test
  void cancelledAppointmentsAreNotInTheQueue() {
    List<AppointmentRecord> day =
        List.of(appointment(1L, CANCELLED, 0), appointment(2L, BOOKED, 30));

    Map<Long, Duration> waits = estimatedWaits.byAppointment(day, Map.of(1L, 1), UTC);

    assertThat(waits).doesNotContainKey(1L).containsEntry(2L, Duration.ZERO);
  }

  @Test
  void aSecondParallelPositionRemovesTheWait() {
    List<AppointmentRecord> day =
        List.of(appointment(1L, COMPLETED, 0), appointment(2L, COMPLETED, 30));

    assertThat(estimatedWaits.byAppointment(day, Map.of(1L, 2), UTC))
        .containsEntry(2L, Duration.ZERO);
  }

  private static AppointmentRecord appointment(long id, AppointmentStatus status, int startMinute) {
    Instant start = NINE.plus(Duration.ofMinutes(startMinute));
    return new AppointmentRecord(
        id, 1L, ADVISING, status, start, start.plus(Duration.ofMinutes(30)), null, null);
  }
}
