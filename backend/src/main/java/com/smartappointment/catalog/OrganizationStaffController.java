package com.smartappointment.catalog;

import com.smartappointment.catalog.dto.CreateStaffRequest;
import com.smartappointment.catalog.dto.StaffMemberResponse;
import jakarta.validation.Valid;
import java.security.Principal;
import java.util.List;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

/** Contract operations listStaff and createStaffMember. The principal is the user id. */
@RestController
public class OrganizationStaffController {

  private static final int CREATED = 201;

  private final OrganizationStaffService organizationStaffService;

  public OrganizationStaffController(OrganizationStaffService organizationStaffService) {
    this.organizationStaffService = organizationStaffService;
  }

  @GetMapping("/api/v1/organizations/{organizationId}/staff")
  public List<StaffMemberResponse> listStaff(
      @PathVariable Long organizationId,
      @RequestParam(required = false) Boolean isActive,
      Principal principal) {
    return organizationStaffService.listStaff(
        organizationId, isActive, Long.valueOf(principal.getName()));
  }

  @PostMapping("/api/v1/organizations/{organizationId}/staff")
  public ResponseEntity<StaffMemberResponse> createStaffMember(
      @PathVariable Long organizationId,
      @Valid @RequestBody CreateStaffRequest request,
      Principal principal) {
    return ResponseEntity.status(CREATED)
        .body(
            organizationStaffService.createStaffMember(
                organizationId, request, Long.valueOf(principal.getName())));
  }
}
