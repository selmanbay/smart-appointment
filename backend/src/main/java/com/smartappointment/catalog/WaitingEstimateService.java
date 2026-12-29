package com.smartappointment.catalog;

import com.smartappointment.catalog.dto.ServiceLearning;
import com.smartappointment.catalog.dto.WaitingEstimateResponse;
import com.smartappointment.estimation.LearnedService;
import com.smartappointment.organization.OrganizationService;
import com.smartappointment.organization.dto.WaitingEstimateSettings;
import java.util.Comparator;
import org.springframework.transaction.annotation.Transactional;

/**
 * Contract operations getWaitingEstimate and updateWaitingEstimate (UC-12, UC-19, ADR-0023): the
 * owner chooses how estimates are made and sees what they rest on.
 */
@org.springframework.stereotype.Service
public class WaitingEstimateService {

  private static final double MINUTES_PER_HOUR = 60.0;

  private final CatalogPermissions catalogPermissions;
  private final OrganizationService organizationService;
  private final ServiceRepository serviceRepository;

  WaitingEstimateService(
      CatalogPermissions catalogPermissions,
      OrganizationService organizationService,
      ServiceRepository serviceRepository) {
    this.catalogPermissions = catalogPermissions;
    this.organizationService = organizationService;
    this.serviceRepository = serviceRepository;
  }

  /** 403 unless the caller owns the organization. */
  @Transactional(readOnly = true)
  public WaitingEstimateResponse getWaitingEstimate(Long organizationId, Long callerUserId) {
    catalogPermissions.requireOwner(organizationId, callerUserId);
    return currentEstimate(organizationId);
  }

  /** 403 unless the caller owns the organization. The next request already uses the settings. */
  @Transactional
  public WaitingEstimateResponse updateWaitingEstimate(
      Long organizationId, WaitingEstimateSettings settings, Long callerUserId) {
    catalogPermissions.requireOwner(organizationId, callerUserId);
    organizationService.updateWaitingEstimateSettings(organizationId, settings);
    return currentEstimate(organizationId);
  }

  private WaitingEstimateResponse currentEstimate(Long organizationId) {
    WaitingEstimateSettings settings =
        organizationService.getWaitingEstimateSettings(organizationId);
    return new WaitingEstimateResponse(
        settings.lastServiceWeight(),
        settings.trainingServices(),
        serviceRepository.findByOrganizationIdAndIsActiveTrue(organizationId).stream()
            .sorted(Comparator.comparing(Service::getServiceId))
            .map(service -> toLearning(service, settings))
            .toList());
  }

  private static ServiceLearning toLearning(Service service, WaitingEstimateSettings settings) {
    LearnedService learned = service.toLearnedService();
    int completedServices = learned.history().completedServices();
    boolean hasHistory = completedServices > 0;
    return new ServiceLearning(
        service.getServiceId(),
        service.getName(),
        completedServices,
        ServiceHistoryService.isEstimateReady(service, settings),
        hasHistory ? learned.meanMinutes() : null,
        hasHistory ? MINUTES_PER_HOUR / learned.meanMinutes() : null,
        hasHistory ? learned.durationDistribution().family() : null,
        learned.noShowRate());
  }
}
