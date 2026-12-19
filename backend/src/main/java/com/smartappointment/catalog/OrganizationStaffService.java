package com.smartappointment.catalog;

import com.smartappointment.catalog.dto.CreateStaffRequest;
import com.smartappointment.catalog.dto.StaffMemberResponse;
import java.util.List;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/** Contract operations listStaff and createStaffMember (UC-11), for the organization's owner. */
@Service
public class OrganizationStaffService {

  private static final int DEFAULT_CAPACITY = 1;

  private final StaffRepository staffRepository;
  private final StaffAccounts staffAccounts;
  private final CatalogPermissions catalogPermissions;

  OrganizationStaffService(
      StaffRepository staffRepository,
      StaffAccounts staffAccounts,
      CatalogPermissions catalogPermissions) {
    this.staffRepository = staffRepository;
    this.staffAccounts = staffAccounts;
    this.catalogPermissions = catalogPermissions;
  }

  /** {@code isActive} null lists everyone. */
  @Transactional(readOnly = true)
  public List<StaffMemberResponse> listStaff(
      Long organizationId, Boolean isActive, Long callerUserId) {
    catalogPermissions.requireOwner(organizationId, callerUserId);
    return staffRepository.findOrganizationStaff(organizationId).stream()
        .filter(row -> isActive == null || row.staff().isActive() == isActive)
        .map(StaffMembers::toResponse)
        .toList();
  }

  /** Creates the STAFF account too (ADR-0020); 409 when the e-mail is taken. */
  @Transactional
  public StaffMemberResponse createStaffMember(
      Long organizationId, CreateStaffRequest request, Long callerUserId) {
    catalogPermissions.requireOwner(organizationId, callerUserId);
    Long userId =
        staffAccounts.createStaffAccount(request.fullName(), request.email(), organizationId);
    Staff staff =
        new Staff(userId, request.capacity() == null ? DEFAULT_CAPACITY : request.capacity());
    staff.setTitle(request.title());
    staffRepository.saveAndFlush(staff);
    return StaffMembers.toResponse(new StaffAccountRow(staff, request.fullName().trim()));
  }
}
