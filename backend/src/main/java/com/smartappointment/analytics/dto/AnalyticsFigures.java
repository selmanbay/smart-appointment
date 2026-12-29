package com.smartappointment.analytics.dto;

/**
 * Workload figures for one period (contract: AnalyticsFigures). Rates follow SRS 2.6: cancellation
 * rate = cancelled / booked, no-show rate = no-shows / (booked - cancelled); occupancy is Eq. 2.
 * {@code arrivalsPerHour} is lambda and {@code servicesPerHour} is mu of SRS 2.6. The nullable
 * figures are null when the period has nothing to measure them from. The last two compare the Eq. 4
 * estimate with the measured wait of the same appointments (milestone 6).
 */
public record AnalyticsFigures(
    int booked,
    int completed,
    int cancelled,
    int noShows,
    double cancellationRate,
    double noShowRate,
    Double meanWaitMinutes,
    Double occupancy,
    Double arrivalsPerHour,
    Double servicesPerHour,
    Double meanRating,
    Double meanEstimatedWaitMinutes,
    Double meanEstimationErrorMinutes) {}
