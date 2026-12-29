package com.smartappointment.catalog;

import com.smartappointment.estimation.LearnedService;
import com.smartappointment.estimation.ServiceHistory;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.math.BigDecimal;
import java.math.RoundingMode;

/**
 * Something an organization offers for booking, with an expected and a learned duration (SRS Table
 * 9, F3, F9).
 */
@Entity
@Table(name = "service")
public class Service {

  @Id
  @GeneratedValue(strategy = GenerationType.IDENTITY)
  @Column(name = "service_id")
  private Long serviceId;

  @Column(name = "org_id", nullable = false)
  private Long organizationId;

  @Column(name = "name", length = 200, nullable = false)
  private String name;

  @Column(name = "description")
  private String description;

  @Column(name = "expected_duration_min", nullable = false)
  private int expectedDurationMin;

  @Column(name = "learned_duration_min", precision = 7, scale = 2)
  private BigDecimal learnedDurationMin;

  @Column(name = "completed_count", nullable = false)
  private int completedCount;

  @Column(name = "mean_log_duration")
  private Double meanLogDuration;

  @Column(name = "mean_squared_log_duration")
  private Double meanSquaredLogDuration;

  @Column(name = "no_show_count", nullable = false)
  private int noShowCount;

  @Column(name = "buffer_min", nullable = false)
  private int bufferMin;

  @Column(name = "is_active", nullable = false)
  private boolean isActive = true;

  protected Service() {}

  public Service(Long organizationId, String name, int expectedDurationMin) {
    this.organizationId = organizationId;
    this.name = name;
    this.expectedDurationMin = expectedDurationMin;
  }

  public Long getServiceId() {
    return serviceId;
  }

  public Long getOrganizationId() {
    return organizationId;
  }

  public String getName() {
    return name;
  }

  public void setName(String name) {
    this.name = name;
  }

  public String getDescription() {
    return description;
  }

  public void setDescription(String description) {
    this.description = description;
  }

  public int getExpectedDurationMin() {
    return expectedDurationMin;
  }

  public void setExpectedDurationMin(int expectedDurationMin) {
    this.expectedDurationMin = expectedDurationMin;
  }

  public BigDecimal getLearnedDurationMin() {
    return learnedDurationMin;
  }

  /** What the waiting estimate uses: the expected duration and the learned averages (ADR-0023). */
  public LearnedService toLearnedService() {
    ServiceHistory history =
        completedCount == 0
            ? ServiceHistory.NONE
            : new ServiceHistory(
                completedCount,
                learnedDurationMin.doubleValue(),
                meanLogDuration,
                meanSquaredLogDuration);
    return new LearnedService(expectedDurationMin, history, noShowCount);
  }

  /** Stores the averages after a completed appointment (SRS Eq. 3). */
  public void setHistory(ServiceHistory history) {
    this.completedCount = history.completedServices();
    this.learnedDurationMin =
        BigDecimal.valueOf(history.meanMinutes()).setScale(2, RoundingMode.HALF_UP);
    this.meanLogDuration = history.meanLog();
    this.meanSquaredLogDuration = history.meanSquaredLog();
  }

  public void countNoShow() {
    noShowCount++;
  }

  public int getBufferMin() {
    return bufferMin;
  }

  public void setBufferMin(int bufferMin) {
    this.bufferMin = bufferMin;
  }

  public boolean isActive() {
    return isActive;
  }

  public void setActive(boolean active) {
    this.isActive = active;
  }
}
