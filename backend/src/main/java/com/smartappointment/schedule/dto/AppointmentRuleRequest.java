package com.smartappointment.schedule.dto;

import jakarta.validation.constraints.Min;

/**
 * Body of PUT /services/{serviceId}/rule (contract: AppointmentRule, UC-12). A null limit does not
 * apply (SRS 2.5).
 */
public record AppointmentRuleRequest(
    @Min(0) Integer maxAdvanceDays,
    @Min(0) Integer minLeadHours,
    @Min(0) Integer cancelDeadlineHours,
    @Min(1) Integer maxActivePerUser) {}
