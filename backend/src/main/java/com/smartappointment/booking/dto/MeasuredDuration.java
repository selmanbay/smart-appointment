package com.smartappointment.booking.dto;

import java.time.Duration;

/** How long one completed appointment really took, from service start to completion. */
public record MeasuredDuration(Long serviceId, Duration duration) {}
