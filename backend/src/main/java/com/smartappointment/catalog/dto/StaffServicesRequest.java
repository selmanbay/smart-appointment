package com.smartappointment.catalog.dto;

import jakarta.validation.constraints.NotNull;
import java.util.Set;

/** Body of PUT /staff/{staffId}/services: the full list of services provided (UC-11). */
public record StaffServicesRequest(@NotNull Set<@NotNull Long> serviceIds) {}
