package com.smartappointment.catalog;

import com.smartappointment.catalog.dto.StaffMemberResponse;
import com.smartappointment.catalog.dto.StaffServicesRequest;
import com.smartappointment.catalog.dto.UpdateStaffRequest;
import jakarta.validation.Valid;
import java.security.Principal;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RestController;

/** Contract operations updateStaffMember and setStaffServices. The principal is the user id. */
@RestController
public class StaffSettingsController {

  private final StaffSettingsService staffSettingsService;

  public StaffSettingsController(StaffSettingsService staffSettingsService) {
    this.staffSettingsService = staffSettingsService;
  }

  @PatchMapping("/api/v1/staff/{staffId}")
  public StaffMemberResponse updateStaffMember(
      @PathVariable Long staffId,
      @Valid @RequestBody UpdateStaffRequest request,
      Principal principal) {
    return staffSettingsService.updateStaffMember(
        staffId, request, Long.valueOf(principal.getName()));
  }

  @PutMapping("/api/v1/staff/{staffId}/services")
  public ResponseEntity<Void> setStaffServices(
      @PathVariable Long staffId,
      @Valid @RequestBody StaffServicesRequest request,
      Principal principal) {
    staffSettingsService.setStaffServices(
        staffId, request.serviceIds(), Long.valueOf(principal.getName()));
    return ResponseEntity.noContent().build();
  }
}
