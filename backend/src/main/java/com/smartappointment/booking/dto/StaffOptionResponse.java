package com.smartappointment.booking.dto;

import java.time.OffsetDateTime;

/**
 * One ranked staff member for a service and day (contract: StaffOption). {@code nextFreeSlot} is
 * null when the staff member has no free slot that day; {@code estimatedWaitMinutes} is then null
 * too, and also while the service has too few completed appointments.
 */
public record StaffOptionResponse(
    Long staffId,
    String fullName,
    String title,
    String photoUrl,
    int rank,
    boolean isRecommended,
    String recommendationReason,
    OffsetDateTime nextFreeSlot,
    Long estimatedWaitMinutes,
    int bookedSlots,
    int totalSlots,
    Double meanRating) {}
