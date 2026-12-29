package com.smartappointment.estimation;

import static org.assertj.core.api.Assertions.assertThat;

import java.util.List;
import org.junit.jupiter.api.Test;

class StaffRankingTest {

  @Test
  void theShortestEstimatedWaitComesFirst() {
    List<RankingCandidate> ranked =
        StaffRanking.rank(
            List.of(candidate(1, 15L, 4.9), candidate(2, 5L, 4.1), candidate(3, 10L, null)));

    assertThat(ranked).extracting(RankingCandidate::staffId).containsExactly(2L, 3L, 1L);
  }

  @Test
  void anEqualWaitIsBrokenByTheHigherMeanRating() {
    List<RankingCandidate> ranked =
        StaffRanking.rank(List.of(candidate(1, 5L, 4.7), candidate(2, 5L, 4.8)));

    assertThat(ranked).extracting(RankingCandidate::staffId).containsExactly(2L, 1L);
  }

  @Test
  void staffWithoutARatingComeAfterRatedStaffWithTheSameWait() {
    List<RankingCandidate> ranked =
        StaffRanking.rank(List.of(candidate(1, 5L, null), candidate(2, 5L, 1.0)));

    assertThat(ranked).extracting(RankingCandidate::staffId).containsExactly(2L, 1L);
  }

  @Test
  void staffWithoutAFreeSlotComeLast() {
    List<RankingCandidate> ranked =
        StaffRanking.rank(List.of(candidate(1, null, 5.0), candidate(2, 60L, null)));

    assertThat(ranked).extracting(RankingCandidate::staffId).containsExactly(2L, 1L);
  }

  @Test
  void aFullTieKeepsStaffIdOrder() {
    List<RankingCandidate> ranked =
        StaffRanking.rank(List.of(candidate(7, 0L, 4.5), candidate(3, 0L, 4.5)));

    assertThat(ranked).extracting(RankingCandidate::staffId).containsExactly(3L, 7L);
  }

  @Test
  void whileThereAreNoEstimatesTheLeastBookedDayComesFirst() {
    List<RankingCandidate> ranked =
        StaffRanking.rank(
            List.of(
                new RankingCandidate(1, false, null, 1.0, 5.0),
                new RankingCandidate(2, true, null, 0.75, 4.9),
                new RankingCandidate(3, true, null, 0.25, 4.1),
                new RankingCandidate(4, true, null, 0.25, 4.6)));

    assertThat(ranked).extracting(RankingCandidate::staffId).containsExactly(4L, 3L, 2L, 1L);
  }

  /** Without an estimated wait there is no free slot; every day is half booked. */
  private static RankingCandidate candidate(
      long staffId, Long estimatedWaitMinutes, Double meanRating) {
    return new RankingCandidate(
        staffId, estimatedWaitMinutes != null, estimatedWaitMinutes, 0.5, meanRating);
  }
}
