package com.smartappointment.analytics;

import static java.util.Comparator.comparingDouble;
import static java.util.stream.Collectors.groupingBy;
import static java.util.stream.Collectors.mapping;
import static java.util.stream.Collectors.toList;

import com.smartappointment.analytics.dto.DurationSuggestion;
import com.smartappointment.auth.AccountService;
import com.smartappointment.booking.AppointmentRecordService;
import com.smartappointment.booking.dto.MeasuredDuration;
import com.smartappointment.catalog.CatalogService;
import com.smartappointment.common.web.ForbiddenException;
import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.util.Comparator;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * Contract operation listDurationSuggestions (ADR-0022): which active services need another
 * duration, judged by how long their appointments took lately. Nothing is stored or changed; the
 * owner decides (UC-12).
 */
@Service
public class DurationSuggestionService {

  private static final Comparator<DurationSuggestion> LONGEST_WAIT_FIRST =
      comparingDouble(suggestion -> -suggestion.current().longestMeanWaitMinutes());

  private final AccountService accountService;
  private final CatalogService catalogService;
  private final AppointmentRecordService appointmentRecordService;
  private final Clock clock;

  DurationSuggestionService(
      AccountService accountService,
      CatalogService catalogService,
      AppointmentRecordService appointmentRecordService,
      Clock clock) {
    this.accountService = accountService;
    this.catalogService = catalogService;
    this.appointmentRecordService = appointmentRecordService;
    this.clock = clock;
  }

  /** 403 unless the caller owns the organization. */
  @Transactional(readOnly = true)
  public List<DurationSuggestion> listSuggestions(Long organizationId, Long callerUserId) {
    if (!accountService.currentAccount(callerUserId).isOwnerOf(organizationId)) {
      throw new ForbiddenException("Only the organization's owner can see its suggestions.");
    }
    Map<Long, List<Duration>> durationsByService = recentDurations(organizationId);
    return catalogService.listActiveServices(organizationId).stream()
        .map(service ->
            ServiceDurationReview.review(
                service, durationsByService.getOrDefault(service.serviceId(), List.of())))
        .flatMap(Optional::stream)
        .sorted(LONGEST_WAIT_FIRST)
        .toList();
  }

  private Map<Long, List<Duration>> recentDurations(Long organizationId) {
    Instant now = clock.instant();
    return appointmentRecordService
        .findMeasuredDurations(organizationId, now.minus(ServiceDurationReview.LOOK_BACK), now)
        .stream()
        .collect(
            groupingBy(MeasuredDuration::serviceId, mapping(MeasuredDuration::duration, toList())));
  }
}
