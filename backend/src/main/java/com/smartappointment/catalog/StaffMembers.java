package com.smartappointment.catalog;

import com.smartappointment.catalog.dto.StaffMemberResponse;

/** {@link StaffAccountRow} in the contract's shape (contract: StaffMember). */
final class StaffMembers {

  private StaffMembers() {}

  static StaffMemberResponse toResponse(StaffAccountRow row) {
    Staff staff = row.staff();
    return new StaffMemberResponse(
        staff.getStaffId(),
        staff.getUserId(),
        row.fullName(),
        staff.getTitle(),
        staff.getPhotoUrl(),
        staff.getCapacity(),
        staff.isActive(),
        staff.getServices().stream().map(Service::getServiceId).sorted().toList());
  }
}
