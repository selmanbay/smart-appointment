package com.smartappointment.catalog;

import com.smartappointment.catalog.dto.ServiceRequest;
import com.smartappointment.catalog.dto.ServiceResponse;
import com.smartappointment.catalog.dto.UpdateServiceRequest;
import jakarta.validation.Valid;
import java.security.Principal;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RestController;

/** Contract operations createService and updateService. The principal is the user id. */
@RestController
public class ServiceSettingsController {

  private static final int CREATED = 201;

  private final ServiceSettingsService serviceSettingsService;

  public ServiceSettingsController(ServiceSettingsService serviceSettingsService) {
    this.serviceSettingsService = serviceSettingsService;
  }

  @PostMapping("/api/v1/organizations/{organizationId}/services")
  public ResponseEntity<ServiceResponse> createService(
      @PathVariable Long organizationId,
      @Valid @RequestBody ServiceRequest request,
      Principal principal) {
    return ResponseEntity.status(CREATED)
        .body(
            serviceSettingsService.createService(
                organizationId, request, Long.valueOf(principal.getName())));
  }

  @PatchMapping("/api/v1/services/{serviceId}")
  public ServiceResponse updateService(
      @PathVariable Long serviceId,
      @Valid @RequestBody UpdateServiceRequest request,
      Principal principal) {
    return serviceSettingsService.updateService(
        serviceId, request, Long.valueOf(principal.getName()));
  }
}
