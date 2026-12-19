package com.smartappointment.organization.dto;

import jakarta.validation.Valid;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

/** Body of POST /api/v1/organizations (contract: CreateOrganizationRequest, UC-16). */
public record CreateOrganizationRequest(
    @NotBlank @Size(max = 200) String name,
    @Size(max = 500) String address,
    @NotBlank @Size(max = 64) String timezone,
    @NotNull @Valid OwnerDetails owner) {

  /** The owner account created with the organization (ADR-0020). */
  public record OwnerDetails(
      @NotBlank @Size(max = 200) String fullName, @NotBlank @Email @Size(max = 320) String email) {}
}
