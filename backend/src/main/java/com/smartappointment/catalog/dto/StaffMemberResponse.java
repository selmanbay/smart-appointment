package com.smartappointment.catalog.dto;

import java.util.List;

/** A staff member as the owner manages them (contract: StaffMember, UC-11). */
public record StaffMemberResponse(
    Long staffId,
    Long userId,
    String fullName,
    String title,
    String photoUrl,
    int capacity,
    boolean isActive,
    List<Long> serviceIds) {}
