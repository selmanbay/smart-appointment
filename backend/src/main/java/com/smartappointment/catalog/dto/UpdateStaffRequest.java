package com.smartappointment.catalog.dto;

import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.Size;
import java.util.Objects;
import java.util.stream.Stream;

/** Body of PATCH /staff/{staffId} (contract: UpdateStaffRequest, UC-11, UC-12). */
public record UpdateStaffRequest(
    @Size(max = 100) String title, @Min(1) Integer capacity, Boolean isActive) {

  /** The contract asks for at least one field (minProperties: 1). */
  public boolean hasChanges() {
    return Stream.of(title, capacity, isActive).anyMatch(Objects::nonNull);
  }
}
