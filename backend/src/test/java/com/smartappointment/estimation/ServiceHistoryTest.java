package com.smartappointment.estimation;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.within;

import java.time.Duration;
import org.junit.jupiter.api.Test;

/** SRS Eq. 3 with the weight max(1/n, alpha). */
class ServiceHistoryTest {

  private static final double EXACT = 1e-9;

  @Test
  void theFirstServicesCountEqually() {
    ServiceHistory history = historyOf(0.05, 20, 40, 60);

    assertThat(history.completedServices()).isEqualTo(3);
    assertThat(history.meanMinutes()).isCloseTo(40, within(EXACT));
    assertThat(history.meanLog())
        .isCloseTo((Math.log(20) + Math.log(40) + Math.log(60)) / 3, within(EXACT));
  }

  @Test
  void afterOneOverAlphaServicesTheNewestOneWeighsAlpha() {
    // alpha = 0.5: 10 and 20 average to 15, then 0.5 * 40 + 0.5 * 15.
    assertThat(historyOf(0.5, 10, 20, 40).meanMinutes()).isCloseTo(27.5, within(EXACT));
  }

  @Test
  void secondsOfTheMeasuredTimeCount() {
    ServiceHistory history = ServiceHistory.NONE.with(Duration.ofSeconds(90), 0.05);

    assertThat(history.meanMinutes()).isCloseTo(1.5, within(EXACT));
  }

  private static ServiceHistory historyOf(double lastServiceWeight, int... minutes) {
    ServiceHistory history = ServiceHistory.NONE;
    for (int measured : minutes) {
      history = history.with(Duration.ofMinutes(measured), lastServiceWeight);
    }
    return history;
  }
}
