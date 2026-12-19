package com.smartappointment.catalog;

import com.smartappointment.catalog.dto.ServiceRequest;
import com.smartappointment.catalog.dto.ServiceResponse;
import com.smartappointment.catalog.dto.UpdateServiceRequest;
import com.smartappointment.common.web.BadRequestException;
import com.smartappointment.common.web.ResourceNotFoundException;
import org.springframework.transaction.annotation.Transactional;

/**
 * Contract operations createService and updateService (UC-11, UC-12). Annotated with the
 * fully-qualified stereotype because the {@link Service} entity has the same simple name
 * (ADR-0016). A service is never deleted; the owner sets {@code isActive} to false.
 */
@org.springframework.stereotype.Service
public class ServiceSettingsService {

  private final ServiceRepository serviceRepository;
  private final CatalogPermissions catalogPermissions;

  ServiceSettingsService(
      ServiceRepository serviceRepository, CatalogPermissions catalogPermissions) {
    this.serviceRepository = serviceRepository;
    this.catalogPermissions = catalogPermissions;
  }

  @Transactional
  public ServiceResponse createService(
      Long organizationId, ServiceRequest request, Long callerUserId) {
    catalogPermissions.requireOwner(organizationId, callerUserId);
    Service service =
        new Service(organizationId, request.name().trim(), request.expectedDurationMinutes());
    service.setDescription(request.description());
    service.setBufferMin(request.bufferMinutes() == null ? 0 : request.bufferMinutes());
    return CatalogService.toResponse(serviceRepository.saveAndFlush(service));
  }

  /** 400 for an empty body, 404 for a missing service, 403 unless the caller owns it. */
  @Transactional
  public ServiceResponse updateService(
      Long serviceId, UpdateServiceRequest request, Long callerUserId) {
    if (!request.hasChanges()) {
      throw new BadRequestException("Send at least one field.");
    }
    Service service =
        serviceRepository
            .findById(serviceId)
            .orElseThrow(() -> new ResourceNotFoundException("Service", serviceId));
    catalogPermissions.requireOwner(service.getOrganizationId(), callerUserId);
    apply(service, request);
    return CatalogService.toResponse(service);
  }

  private static void apply(Service service, UpdateServiceRequest request) {
    if (request.name() != null) {
      service.setName(request.name().trim());
    }
    if (request.description() != null) {
      service.setDescription(request.description());
    }
    if (request.expectedDurationMinutes() != null) {
      service.setExpectedDurationMin(request.expectedDurationMinutes());
    }
    if (request.bufferMinutes() != null) {
      service.setBufferMin(request.bufferMinutes());
    }
    if (request.isActive() != null) {
      service.setActive(request.isActive());
    }
  }
}
