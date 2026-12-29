package com.smartappointment.estimation;

import static org.assertj.core.api.Assertions.assertThat;

import java.time.Duration;
import java.util.Collections;
import org.junit.jupiter.api.Test;

class SuggestedDurationTest {

  private static final int ENOUGH = SuggestedDuration.FEWEST_MEASURED;

  @Test
  void aDurationThatIsTooShortIsRaisedToTheShortestOneThatStaysOnTime() {
    assertThat(SuggestedDuration.minutes(always(34, ENOUGH), 30, Duration.ZERO)).hasValue(35);
  }

  @Test
  void aSmallOverrunIsAcceptedWhileTheLastWaitStaysWithinFiveMinutes() {
    // Six appointments of 31 minutes in 30-minute slots: the last one waits 5 minutes.
    assertThat(SuggestedDuration.minutes(always(31, ENOUGH), 30, Duration.ZERO)).isEmpty();
  }

  @Test
  void aDurationThatIsLongerThanNeededIsLowered() {
    assertThat(SuggestedDuration.minutes(always(20, ENOUGH), 45, Duration.ZERO)).hasValue(20);
  }

  @Test
  void theBufferAlreadyAbsorbsPartOfTheOverrun() {
    assertThat(SuggestedDuration.minutes(always(34, ENOUGH), 30, Duration.ofMinutes(5))).isEmpty();
  }

  @Test
  void aFittingDurationThatIsNotAMultipleOfFiveIsLeftAlone() {
    assertThat(SuggestedDuration.minutes(always(33, ENOUGH), 33, Duration.ZERO)).isEmpty();
  }

  @Test
  void aServiceThatDoesNotFitTwiceInARunGetsNoSuggestion() {
    assertThat(SuggestedDuration.minutes(always(100, ENOUGH), 60, Duration.ZERO)).isEmpty();
  }

  @Test
  void aLongDurationForAShortServiceIsLowered() {
    assertThat(SuggestedDuration.minutes(always(30, ENOUGH), 240, Duration.ZERO)).hasValue(30);
  }

  @Test
  void tooFewMeasuredAppointmentsSuggestNothing() {
    assertThat(SuggestedDuration.minutes(always(60, ENOUGH - 1), 30, Duration.ZERO)).isEmpty();
  }

  private static MeasuredDurations always(int minutes, int count) {
    return new MeasuredDurations(Collections.nCopies(count, Duration.ofMinutes(minutes)));
  }
}
