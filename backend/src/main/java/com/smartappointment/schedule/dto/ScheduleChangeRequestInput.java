package com.smartappointment.schedule.dto;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;

/**
 * Body of POST /staff/{staffId}/schedule-change-requests (contract: ScheduleChangeRequestInput).
 */
public record ScheduleChangeRequestInput(
    @NotNull @Min(1) @Max(7) Integer dayOfWeek,
    @NotNull @Pattern(regexp = WorkingHoursInput.TIME) String newStartTime,
    @NotNull @Pattern(regexp = WorkingHoursInput.TIME) String newEndTime) {}
