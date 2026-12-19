package com.smartappointment.catalog.dto;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

/** Body of POST /organizations/{organizationId}/services (contract: ServiceRequest, UC-11). */
public record ServiceRequest(
    @NotBlank @Size(max = 200) String name,
    String description,
    @NotNull @Min(1) @Max(480) Integer expectedDurationMinutes,
    @Min(0) @Max(120) Integer bufferMinutes) {}
