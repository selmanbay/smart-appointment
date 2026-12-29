package com.smartappointment.organization.dto;

import com.smartappointment.common.web.PictureAddress;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import java.util.Map;
import java.util.Objects;
import java.util.stream.Stream;

/** Body of PATCH /api/v1/organizations/{id} (contract: UpdateOrganizationRequest, UC-13, UC-16). */
public record UpdateOrganizationRequest(
    @Size(max = 200) @Pattern(regexp = ".*\\S.*", message = "must not be blank") String name,
    @Size(max = 500) String address,
    @Size(max = 64) String timezone,
    @PictureAddress String logoUrl,
    Map<String, String> terminology,
    Long ownerUserId,
    Boolean isActive) {

  /** The contract asks for at least one field (minProperties: 1). */
  public boolean hasChanges() {
    return Stream.of(name, address, timezone, logoUrl, terminology, ownerUserId, isActive)
        .anyMatch(Objects::nonNull);
  }

  /** Only the system admin may change the owner or the active flag (UC-16). */
  public boolean changesAdminFields() {
    return ownerUserId != null || isActive != null;
  }
}
