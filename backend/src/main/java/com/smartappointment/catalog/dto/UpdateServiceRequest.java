package com.smartappointment.catalog.dto;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import java.util.Objects;
import java.util.stream.Stream;

/** Body of PATCH /services/{serviceId} (contract: UpdateServiceRequest, UC-11, UC-12). */
public record UpdateServiceRequest(
    @Size(max = 200) @Pattern(regexp = ".*\\S.*", message = "must not be blank") String name,
    String description,
    @Min(1) @Max(480) Integer expectedDurationMinutes,
    @Min(0) @Max(120) Integer bufferMinutes,
    Boolean isActive) {

  /** The contract asks for at least one field (minProperties: 1). */
  public boolean hasChanges() {
    return Stream.of(name, description, expectedDurationMinutes, bufferMinutes, isActive)
        .anyMatch(Objects::nonNull);
  }
}
