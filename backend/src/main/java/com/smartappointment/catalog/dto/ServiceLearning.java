package com.smartappointment.catalog.dto;

import com.smartappointment.estimation.DurationFamily;

/**
 * What the completed appointments of one service taught the system (contract: ServiceLearning). The
 * nullable figures are null before the first completed appointment.
 */
public record ServiceLearning(
    Long serviceId,
    String serviceName,
    int completedServices,
    boolean isEstimateReady,
    Double meanDurationMinutes,
    Double servicesPerHour,
    DurationFamily distribution,
    double noShowRate) {}
