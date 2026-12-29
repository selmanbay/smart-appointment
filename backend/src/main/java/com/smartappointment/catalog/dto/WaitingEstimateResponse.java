package com.smartappointment.catalog.dto;

import java.math.BigDecimal;
import java.util.List;

/** The owner's settings and what every active service has learned (contract: WaitingEstimate). */
public record WaitingEstimateResponse(
    BigDecimal lastServiceWeight, int trainingServices, List<ServiceLearning> services) {}
