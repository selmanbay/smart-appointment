package com.smartappointment.booking.dto;

import jakarta.validation.constraints.NotNull;
import java.time.LocalDate;
import org.springframework.format.annotation.DateTimeFormat;

/**
 * Query parameters of GET /organizations/{organizationId}/appointments (UC-14): the days to list,
 * inclusive and in the organization's time zone, and an optional staff member.
 */
public record TeamScheduleQuery(
    @NotNull @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate from,
    @NotNull @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate to,
    Long staffId) {}
