package com.smartappointment.organization.dto;

import jakarta.validation.constraints.DecimalMax;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Digits;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;
import java.math.BigDecimal;

/**
 * What the owner decides about the waiting estimates (contract: WaitingEstimateSettings, ADR-0023):
 * alpha of SRS Eq. 3, and how many completed appointments a service needs before customers see its
 * estimates.
 */
public record WaitingEstimateSettings(
    @NotNull @DecimalMin("0.01") @DecimalMax("0.50") @Digits(integer = 1, fraction = 2)
        BigDecimal lastServiceWeight,
    @NotNull @Min(5) @Max(500) Integer trainingServices) {}
