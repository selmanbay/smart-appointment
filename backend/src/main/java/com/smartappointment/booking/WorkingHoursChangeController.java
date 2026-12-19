package com.smartappointment.booking;

import com.smartappointment.schedule.dto.WorkingHoursInput;
import com.smartappointment.schedule.dto.WorkingHoursResponse;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Size;
import java.security.Principal;
import java.util.List;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RestController;

/** Contract operation setWorkingHours. The principal name is the token subject (user id). */
@RestController
public class WorkingHoursChangeController {

  private static final int DAYS_PER_WEEK = 7;

  private final WorkingHoursChangeService workingHoursChangeService;

  public WorkingHoursChangeController(WorkingHoursChangeService workingHoursChangeService) {
    this.workingHoursChangeService = workingHoursChangeService;
  }

  @PutMapping("/api/v1/staff/{staffId}/working-hours")
  public List<WorkingHoursResponse> setWorkingHours(
      @PathVariable Long staffId,
      @RequestBody @Size(max = DAYS_PER_WEEK) List<@Valid WorkingHoursInput> workingHours,
      Principal principal) {
    return workingHoursChangeService.setWorkingHours(
        staffId, workingHours, Long.valueOf(principal.getName()));
  }
}
