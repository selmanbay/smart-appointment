package com.smartappointment.catalog.dto;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

/** Body of POST /organizations/{organizationId}/staff (contract: CreateStaffRequest, UC-11). */
public record CreateStaffRequest(
    @NotBlank @Size(max = 200) String fullName,
    @NotBlank @Email @Size(max = 320) String email,
    @Size(max = 100) String title,
    @Min(1) Integer capacity) {}
