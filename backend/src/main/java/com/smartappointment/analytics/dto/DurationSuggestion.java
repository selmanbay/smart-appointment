package com.smartappointment.analytics.dto;

/** A service whose booked duration does not fit the measured one (contract: DurationSuggestion). */
public record DurationSuggestion(
    Long serviceId,
    String serviceName,
    int measuredAppointments,
    int measuredDays,
    double medianDurationMinutes,
    int runMinutes,
    DurationOption current,
    DurationOption suggested) {}
