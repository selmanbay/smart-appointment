package com.smartappointment.estimation;

/**
 * One staff member to rank. {@code estimatedWaitMinutes} is the mean wait of their next free slot
 * (SRS Eq. 4), {@code null} while the service has too few completed appointments for an estimate;
 * {@code bookedShare} is how much of their day is booked (0 to 1); {@code meanRating} is {@code
 * null} when nobody has rated them yet.
 */
public record RankingCandidate(
    long staffId,
    boolean hasFreeSlot,
    Long estimatedWaitMinutes,
    double bookedShare,
    Double meanRating) {

  public boolean hasEstimate() {
    return estimatedWaitMinutes != null;
  }
}
