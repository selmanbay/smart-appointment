package com.smartappointment.catalog;

import com.smartappointment.catalog.dto.StaffMemberResponse;
import com.smartappointment.catalog.dto.UpdateStaffRequest;
import com.smartappointment.common.web.BadRequestException;
import java.util.List;
import java.util.Set;
import org.springframework.transaction.annotation.Transactional;

/**
 * Contract operations updateStaffMember and setStaffServices (UC-11, UC-12). Annotated with the
 * fully-qualified stereotype because the {@link Service} entity has the same simple name
 * (ADR-0016). A staff member is never deleted; the owner sets {@code isActive} to false.
 */
@org.springframework.stereotype.Service
public class StaffSettingsService {

  private final OwnedStaff ownedStaff;
  private final ServiceRepository serviceRepository;

  StaffSettingsService(OwnedStaff ownedStaff, ServiceRepository serviceRepository) {
    this.ownedStaff = ownedStaff;
    this.serviceRepository = serviceRepository;
  }

  /** 400 for an empty body, 404 for a missing staff member, 403 unless the caller owns it. */
  @Transactional
  public StaffMemberResponse updateStaffMember(
      Long staffId, UpdateStaffRequest request, Long callerUserId) {
    if (!request.hasChanges()) {
      throw new BadRequestException("Send at least one field.");
    }
    StaffAccountRow row = ownedStaff.load(staffId, callerUserId);
    Staff staff = row.staff();
    if (request.title() != null) {
      staff.setTitle(request.title());
    }
    if (request.photoUrl() != null) {
      staff.setPhotoUrl(request.photoUrl().isEmpty() ? null : request.photoUrl());
    }
    if (request.capacity() != null) {
      staff.setCapacity(request.capacity());
    }
    if (request.isActive() != null) {
      staff.setActive(request.isActive());
    }
    return StaffMembers.toResponse(row);
  }

  /** Replaces the services; 400 when one is missing or belongs to another organization. */
  @Transactional
  public void setStaffServices(Long staffId, Set<Long> serviceIds, Long callerUserId) {
    Staff staff = ownedStaff.load(staffId, callerUserId).staff();
    Long organizationId = ownedStaff.organizationOf(staffId);
    List<Service> services = serviceRepository.findAllById(serviceIds);
    boolean areAllOwn =
        services.size() == serviceIds.size()
            && services.stream()
                .allMatch(service -> service.getOrganizationId().equals(organizationId));
    if (!areAllOwn) {
      throw new BadRequestException("Every service must exist and belong to the organization.");
    }
    staff.getServices().clear();
    staff.getServices().addAll(services);
  }
}
