package com.smartappointment.booking.dto;

import java.time.OffsetDateTime;

/**
 * One free slot (contract: Slot), with the offset of the organization's time zone. {@code
 * estimatedWaitMinutes} is null while the service has too few completed appointments.
 */
public record SlotResponse(
    OffsetDateTime start, OffsetDateTime end, int remainingCapacity, Long estimatedWaitMinutes) {}
