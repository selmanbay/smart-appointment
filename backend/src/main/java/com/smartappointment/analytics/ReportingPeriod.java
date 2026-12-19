package com.smartappointment.analytics;

import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneId;
import java.time.temporal.ChronoUnit;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;

/**
 * The days of an analytics request, both included, and the instants [start, until) they cover in
 * the organization's time zone.
 */
record ReportingPeriod(LocalDate from, LocalDate to, Instant start, Instant until, ZoneId zone) {

  /** About a year; longer periods would read too many rows in one request. */
  static final int MAX_DAYS = 366;

  /** 400 when {@code to} is before {@code from} or the period is longer than {@link #MAX_DAYS}. */
  static ReportingPeriod between(LocalDate from, LocalDate to, ZoneId zone) {
    if (to.isBefore(from)) {
      throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "'to' must not be before 'from'.");
    }
    if (ChronoUnit.DAYS.between(from, to) >= MAX_DAYS) {
      throw new ResponseStatusException(
          HttpStatus.BAD_REQUEST, "The period can be at most " + MAX_DAYS + " days.");
    }
    return new ReportingPeriod(
        from,
        to,
        from.atStartOfDay(zone).toInstant(),
        to.plusDays(1).atStartOfDay(zone).toInstant(),
        zone);
  }
}
