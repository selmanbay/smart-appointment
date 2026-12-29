package com.smartappointment.catalog;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.within;
import static org.mockito.Mockito.lenient;
import static org.mockito.Mockito.when;

import com.smartappointment.estimation.ServiceHistory;
import com.smartappointment.organization.OrganizationService;
import com.smartappointment.organization.dto.WaitingEstimateSettings;
import java.math.BigDecimal;
import java.time.Duration;
import java.util.Optional;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

@ExtendWith(MockitoExtension.class)
class ServiceHistoryServiceTest {

  private static final long ADVISING = 1L;
  private static final long ORGANIZATION = 7L;

  @Mock private ServiceRepository serviceRepository;
  @Mock private OrganizationService organizationService;

  private final Service advising = new Service(ORGANIZATION, "Academic advising", 30);
  private ServiceHistoryService serviceHistoryService;

  @BeforeEach
  void setUp() {
    lenient().when(serviceRepository.findById(ADVISING)).thenReturn(Optional.of(advising));
    lenient().when(serviceRepository.findLockedById(ADVISING)).thenReturn(Optional.of(advising));
    serviceHistoryService = new ServiceHistoryService(serviceRepository, organizationService);
  }

  @Test
  void aCompletionMovesTheMeanByTheWeightTheOwnerChose() {
    givenSettings("0.20", 30);
    double log = Math.log(30);
    advising.setHistory(new ServiceHistory(50, 30, log, log * log));

    serviceHistoryService.recordCompletion(ADVISING, Duration.ofMinutes(40));

    // SRS Eq. 3: 0.2 * 40 + 0.8 * 30 = 32.
    assertThat(advising.getLearnedDurationMin()).isEqualByComparingTo("32.00");
    ServiceHistory history = advising.toLearnedService().history();
    assertThat(history.completedServices()).isEqualTo(51);
    assertThat(history.meanLog()).isCloseTo(0.2 * Math.log(40) + 0.8 * log, within(1e-9));
  }

  @Test
  void theFirstCompletionReplacesTheExpectedDuration() {
    givenSettings("0.05", 30);

    serviceHistoryService.recordCompletion(ADVISING, Duration.ofMinutes(20));

    assertThat(advising.getLearnedDurationMin()).isEqualByComparingTo("20.00");
  }

  @Test
  void aServiceClosedWithinAMinuteIsNotLearned() {
    givenSettings("0.05", 30);

    serviceHistoryService.recordCompletion(ADVISING, Duration.ofSeconds(3));

    assertThat(advising.getLearnedDurationMin()).isNull();
    assertThat(advising.toLearnedService().history()).isEqualTo(ServiceHistory.NONE);
  }

  @Test
  void estimatesOpenWhenTheTrainingServicesAreReached() {
    givenSettings("0.05", 5);
    advising.setHistory(new ServiceHistory(4, 30, 3.4, 11.6));
    assertThat(serviceHistoryService.isEstimateReady(ADVISING)).isFalse();

    advising.setHistory(new ServiceHistory(5, 30, 3.4, 11.6));
    assertThat(serviceHistoryService.isEstimateReady(ADVISING)).isTrue();
  }

  @Test
  void aNoShowIsCounted() {
    serviceHistoryService.recordNoShow(ADVISING);

    assertThat(advising.toLearnedService().noShows()).isEqualTo(1);
    assertThat(advising.toLearnedService().noShowRate()).isEqualTo(1);
  }

  private void givenSettings(String lastServiceWeight, int trainingServices) {
    when(organizationService.getWaitingEstimateSettings(ORGANIZATION))
        .thenReturn(
            new WaitingEstimateSettings(new BigDecimal(lastServiceWeight), trainingServices));
  }
}
