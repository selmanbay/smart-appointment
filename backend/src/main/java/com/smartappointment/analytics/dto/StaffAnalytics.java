package com.smartappointment.analytics.dto;

/**
 * One staff member's figures (contract: Analytics.byStaff, AnalyticsFigures with staffId and
 * fullName in the same object).
 */
public record StaffAnalytics(
    Long staffId,
    String fullName,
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
    Double meanEstimationErrorMinutes) {

  public static StaffAnalytics from(Long staffId, String fullName, AnalyticsFigures figures) {
    return new StaffAnalytics(
        staffId,
        fullName,
        figures.booked(),
        figures.completed(),
        figures.cancelled(),
        figures.noShows(),
        figures.cancellationRate(),
        figures.noShowRate(),
        figures.meanWaitMinutes(),
        figures.occupancy(),
        figures.arrivalsPerHour(),
        figures.servicesPerHour(),
        figures.meanRating(),
        figures.meanEstimatedWaitMinutes(),
        figures.meanEstimationErrorMinutes());
  }
}
