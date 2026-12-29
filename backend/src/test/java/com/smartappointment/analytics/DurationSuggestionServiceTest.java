package com.smartappointment.analytics;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.assertj.core.api.Assertions.within;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;

import com.smartappointment.analytics.dto.DurationSuggestion;
import com.smartappointment.auth.AccountService;
import com.smartappointment.auth.UserRole;
import com.smartappointment.auth.dto.AccountResponse;
import com.smartappointment.booking.AppointmentRecordService;
import com.smartappointment.booking.dto.MeasuredDuration;
import com.smartappointment.catalog.CatalogService;
import com.smartappointment.catalog.dto.ServiceResponse;
import com.smartappointment.common.web.ForbiddenException;
import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.time.ZoneOffset;
import java.util.Collections;
import java.util.List;
import java.util.stream.Stream;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

/** listDurationSuggestions: only the owner, only active services that need another duration. */
@ExtendWith(MockitoExtension.class)
class DurationSuggestionServiceTest {

  private static final Instant NOW = Instant.parse("2026-12-22T09:00:00Z");
  private static final int MEASURED = 40;

  @Mock private AccountService accountService;
  @Mock private CatalogService catalogService;
  @Mock private AppointmentRecordService appointmentRecordService;

  private DurationSuggestionService service;

  @BeforeEach
  void createService() {
    service =
        new DurationSuggestionService(
            accountService,
            catalogService,
            appointmentRecordService,
            Clock.fixed(NOW, ZoneOffset.UTC));
  }

  @Test
  void aServiceThatRunsOverIsListedWithTheWaitsOfBothDurations() {
    when(accountService.currentAccount(2L)).thenReturn(account(UserRole.ORGANIZATION_OWNER, 1L));
    when(catalogService.listActiveServices(1L))
        .thenReturn(List.of(bookable(5L, "Academic advising"), bookable(6L, "Fits already")));
    when(appointmentRecordService.findMeasuredDurations(
            1L, NOW.minus(ServiceDurationReview.LOOK_BACK), NOW))
        .thenReturn(Stream.concat(measured(5L, 34), measured(6L, 29)).toList());

    List<DurationSuggestion> suggestions = service.listSuggestions(1L, 2L);

    assertThat(suggestions).hasSize(1);
    DurationSuggestion suggestion = suggestions.get(0);
    assertThat(suggestion.serviceName()).isEqualTo("Academic advising");
    assertThat(suggestion.measuredAppointments()).isEqualTo(MEASURED);
    assertThat(suggestion.measuredDays()).isEqualTo(90);
    assertThat(suggestion.runMinutes()).isEqualTo(180);
    assertThat(suggestion.medianDurationMinutes()).isCloseTo(34, within(0.01));
    assertThat(suggestion.current().durationMinutes()).isEqualTo(30);
    assertThat(suggestion.current().meanWaitMinutesByPosition())
        .containsExactly(0.0, 4.0, 8.0, 12.0, 16.0, 20.0);
    assertThat(suggestion.suggested().durationMinutes()).isEqualTo(35);
    assertThat(suggestion.suggested().meanWaitMinutesByPosition())
        .containsExactly(0.0, 0.0, 0.0, 0.0, 0.0);
  }

  @Test
  void theServiceWithTheLongestWaitComesFirst() {
    when(accountService.currentAccount(2L)).thenReturn(account(UserRole.ORGANIZATION_OWNER, 1L));
    when(catalogService.listActiveServices(1L))
        .thenReturn(List.of(bookable(5L, "Runs over a little"), bookable(6L, "Runs over a lot")));
    when(appointmentRecordService.findMeasuredDurations(
            1L, NOW.minus(ServiceDurationReview.LOOK_BACK), NOW))
        .thenReturn(Stream.concat(measured(5L, 32), measured(6L, 41)).toList());

    assertThat(service.listSuggestions(1L, 2L))
        .extracting(DurationSuggestion::serviceName)
        .containsExactly("Runs over a lot", "Runs over a little");
  }

  @Test
  void aServiceWithoutMeasuredAppointmentsIsNotListed() {
    when(accountService.currentAccount(2L)).thenReturn(account(UserRole.ORGANIZATION_OWNER, 1L));
    when(catalogService.listActiveServices(1L)).thenReturn(List.of(bookable(5L, "New service")));
    when(appointmentRecordService.findMeasuredDurations(
            1L, NOW.minus(ServiceDurationReview.LOOK_BACK), NOW))
        .thenReturn(List.of());

    assertThat(service.listSuggestions(1L, 2L)).isEmpty();
  }

  @Test
  void staffAndOwnersOfOtherOrganizationsAreForbidden() {
    when(accountService.currentAccount(4L)).thenReturn(account(UserRole.STAFF, 1L));
    when(accountService.currentAccount(3L)).thenReturn(account(UserRole.ORGANIZATION_OWNER, 7L));

    assertThatThrownBy(() -> service.listSuggestions(1L, 4L))
        .isInstanceOf(ForbiddenException.class);
    assertThatThrownBy(() -> service.listSuggestions(1L, 3L))
        .isInstanceOf(ForbiddenException.class);
    verifyNoInteractions(catalogService, appointmentRecordService);
  }

  private static Stream<MeasuredDuration> measured(Long serviceId, int minutes) {
    return Collections.nCopies(
        MEASURED, new MeasuredDuration(serviceId, Duration.ofMinutes(minutes)))
        .stream();
  }

  private static ServiceResponse bookable(Long serviceId, String name) {
    return new ServiceResponse(serviceId, 1L, name, null, 30, null, 0, true);
  }

  private static AccountResponse account(UserRole role, Long organizationId) {
    return new AccountResponse(9L, "Someone", "s@example.com", null, role, organizationId, null);
  }
}
