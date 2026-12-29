package com.smartappointment.estimation;

import static org.assertj.core.api.Assertions.assertThat;

import java.time.Duration;
import java.util.Arrays;
import java.util.List;
import org.junit.jupiter.api.Test;

class MeasuredDurationsTest {

  private static final Duration CLOSED_RIGHT_AWAY = Duration.ofSeconds(3);
  private static final Duration FORGOTTEN_OPEN = Duration.ofHours(9);

  @Test
  void theMedianIsTheMiddleValueOrTheMeanOfTheTwoMiddleOnes() {
    assertThat(new MeasuredDurations(minutes(50, 20, 30)).median())
        .isEqualTo(Duration.ofMinutes(30));
    assertThat(new MeasuredDurations(minutes(50, 20, 30, 40)).median())
        .isEqualTo(Duration.ofMinutes(35));
  }

  @Test
  void recordingMistakesAreLeftOutAndTheOrderIsKept() {
    List<Duration> recorded =
        List.of(
            Duration.ofMinutes(34),
            CLOSED_RIGHT_AWAY,
            Duration.ofMinutes(12),
            FORGOTTEN_OPEN,
            Duration.ofMinutes(41));

    assertThat(MeasuredDurations.withoutMistakes(recorded).values()).isEqualTo(minutes(34, 12, 41));
  }

  @Test
  void nothingRecordedIsNothingMeasured() {
    assertThat(MeasuredDurations.withoutMistakes(List.of()).count()).isZero();
  }

  private static List<Duration> minutes(int... values) {
    return Arrays.stream(values).mapToObj(Duration::ofMinutes).toList();
  }
}
