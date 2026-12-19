package com.smartappointment.auth.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

/** Body of PUT /api/v1/me/device-token (contract: DeviceTokenRequest, F7). */
public record DeviceTokenRequest(@NotBlank @Size(max = 500) String fcmToken) {}
