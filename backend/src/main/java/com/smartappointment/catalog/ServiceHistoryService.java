package com.smartappointment.catalog;

import static java.util.stream.Collectors.toMap;

import com.smartappointment.common.web.ResourceNotFoundException;
import com.smartappointment.estimation.LearnedService;
import com.smartappointment.organization.OrganizationService;
import com.smartappointment.organization.dto.WaitingEstimateSettings;
import java.time.Duration;
import java.util.Collection;
import java.util.Map;
import org.springframework.transaction.annotation.Transactional;

/**
 * What the completed appointments taught about each service (F9, ADR-0023). Annotated with the
 * fully-qualified stereotype because the {@link Service} entity has the same simple name
 * (ADR-0016).
 */
@org.springframework.stereotype.Service
public class ServiceHistoryService {

  private final ServiceRepository serviceRepository;
  private final OrganizationService organizationService;

  ServiceHistoryService(
      ServiceRepository serviceRepository, OrganizationService organizationService) {
    this.serviceRepository = serviceRepository;
    this.organizationService = organizationService;
  }

  /** The given services, active or not, by service id. */
  @Transactional(readOnly = true)
  public Map<Long, LearnedService> findLearnedServices(Collection<Long> serviceIds) {
    return serviceRepository.findAllById(serviceIds).stream()
        .collect(toMap(Service::getServiceId, Service::toLearnedService));
  }

  /** The service's completed appointments have reached the number its owner asks for. */
  @Transactional(readOnly = true)
  public boolean isEstimateReady(Long serviceId) {
    return serviceRepository
        .findById(serviceId)
        .map(service ->
            isEstimateReady(
                service,
                organizationService.getWaitingEstimateSettings(service.getOrganizationId())))
        .orElse(false);
  }

  static boolean isEstimateReady(Service service, WaitingEstimateSettings settings) {
    int completed = service.toLearnedService().history().completedServices();
    return completed >= settings.trainingServices();
  }

  /**
   * SRS Eq. 3 after a completed appointment (UC-8): the service's averages move towards the
   * measured {@code actualDuration}, by the weight the owner chose. Locks the service row and joins
   * the caller's transaction, so the update commits or rolls back with the completion.
   */
  @Transactional
  public void recordCompletion(Long serviceId, Duration actualDuration) {
    Service service = lock(serviceId);
    double lastServiceWeight =
        organizationService
            .getWaitingEstimateSettings(service.getOrganizationId())
            .lastServiceWeight()
            .doubleValue();
    LearnedService before = service.toLearnedService();
    LearnedService after = before.afterService(actualDuration, lastServiceWeight);
    if (!after.equals(before)) {
      service.setHistory(after.history());
    }
  }

  /** Counts a customer who did not come; same lock and transaction as a completion. */
  @Transactional
  public void recordNoShow(Long serviceId) {
    lock(serviceId).countNoShow();
  }

  private Service lock(Long serviceId) {
    return serviceRepository
        .findLockedById(serviceId)
        .orElseThrow(() -> new ResourceNotFoundException("Service", serviceId));
  }
}
