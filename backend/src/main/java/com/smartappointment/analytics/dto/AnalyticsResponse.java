package com.smartappointment.analytics.dto;

import java.time.LocalDate;
import java.util.List;

/** Figures for the period, in total and per staff member (contract: Analytics). */
public record AnalyticsResponse(
    LocalDate from, LocalDate to, AnalyticsFigures total, List<StaffAnalytics> byStaff) {}
