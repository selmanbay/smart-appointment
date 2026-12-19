package com.smartappointment.schedule.dto;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;

/** One day of PUT /staff/{staffId}/working-hours (contract: WorkingHours, UC-9, UC-12). */
public record WorkingHoursInput(
    @NotNull @Min(1) @Max(7) Integer dayOfWeek,
    @NotNull @Pattern(regexp = WorkingHoursInput.TIME) String startTime,
    @NotNull @Pattern(regexp = WorkingHoursInput.TIME) String endTime,
    @Pattern(regexp = WorkingHoursInput.TIME) String breakStart,
    @Pattern(regexp = WorkingHoursInput.TIME) String breakEnd) {

  /** HH:mm on a 24-hour clock, as in the contract. */
  public static final String TIME = "^([01]\\d|2[0-3]):[0-5]\\d$";
}
