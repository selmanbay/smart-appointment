package com.smartappointment.analytics;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneId;
import org.junit.jupiter.api.Test;
import org.springframework.web.server.ResponseStatusException;

/** The days of an analytics request and the instants they cover. */
class ReportingPeriodTest {

  private static final ZoneId ISTANBUL = ZoneId.of("Europe/Istanbul");

  @Test
  void bothDaysAreIncludedInTheOrganizationsTimeZone() {
    ReportingPeriod period =
        ReportingPeriod.between(LocalDate.of(2026, 12, 1), LocalDate.of(2026, 12, 7), ISTANBUL);

    assertThat(period.start()).isEqualTo(Instant.parse("2026-11-30T21:00:00Z"));
    assertThat(period.until()).isEqualTo(Instant.parse("2026-12-07T21:00:00Z"));
  }

  @Test
  void aSingleDayIsAValidPeriod() {
    LocalDate day = LocalDate.of(2026, 12, 1);

    assertThat(ReportingPeriod.between(day, day, ISTANBUL).until())
        .isEqualTo(Instant.parse("2026-12-01T21:00:00Z"));
  }

  @Test
  void aReversedPeriodIsABadRequest() {
    assertThatThrownBy(() ->
            ReportingPeriod.between(LocalDate.of(2026, 12, 7), LocalDate.of(2026, 12, 1), ISTANBUL))
        .isInstanceOf(ResponseStatusException.class)
        .hasMessageContaining("400");
  }

  @Test
  void aPeriodIsAtMost366Days() {
    LocalDate from = LocalDate.of(2026, 1, 1);

    assertThat(ReportingPeriod.between(from, from.plusDays(365), ISTANBUL)).isNotNull();
    assertThatThrownBy(() -> ReportingPeriod.between(from, from.plusDays(366), ISTANBUL))
        .isInstanceOf(ResponseStatusException.class);
  }
}
