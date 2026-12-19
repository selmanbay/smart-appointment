package com.smartappointment.analytics;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;

import com.jayway.jsonpath.JsonPath;
import com.smartappointment.TestTokens;
import com.smartappointment.TestcontainersConfiguration;
import com.smartappointment.auth.UserRole;
import com.smartappointment.auth.dto.AccountResponse;
import java.sql.Timestamp;
import java.time.Clock;
import java.time.LocalDate;
import java.time.ZoneId;
import java.util.List;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.context.annotation.Import;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;
import org.testcontainers.junit.jupiter.Testcontainers;

/**
 * UC-15 against PostgreSQL and the demo data (two weeks of history and the next working week): the
 * counts match the stored appointments, the rates follow SRS 2.6 and every staff member is listed.
 */
@SpringBootTest(properties = "spring.flyway.locations=classpath:db/migration,classpath:db/seed")
@AutoConfigureMockMvc
@Import(TestcontainersConfiguration.class)
@Testcontainers(disabledWithoutDocker = true)
class AnalyticsIT {

  @Autowired private MockMvc mockMvc;
  @Autowired private JdbcTemplate jdbcTemplate;

  @Test
  void theOwnerSeesFiguresThatMatchTheStoredAppointments() throws Exception {
    ZoneId zone = organizationZone();
    LocalDate from = LocalDate.now(zone).minusDays(20);
    LocalDate to = LocalDate.now(zone).plusDays(10);

    MvcResult result = analytics(ownerToken(), from, to);

    assertThat(result.getResponse().getStatus()).isEqualTo(200);
    String body = result.getResponse().getContentAsString();
    long booked = countStarting(zone, from, to, null);
    long cancelled = countStarting(zone, from, to, "CANCELLED");
    long noShows = countStarting(zone, from, to, "NO_SHOW");
    assertThat(booked).isPositive();
    assertThat(((Number) JsonPath.read(body, "$.total.booked")).longValue()).isEqualTo(booked);
    assertThat(((Number) JsonPath.read(body, "$.total.cancelled")).longValue())
        .isEqualTo(cancelled);
    assertThat(((Number) JsonPath.read(body, "$.total.noShows")).longValue()).isEqualTo(noShows);
    assertThat(((Number) JsonPath.read(body, "$.total.cancellationRate")).doubleValue())
        .isEqualTo((double) cancelled / booked);
    assertThat(((Number) JsonPath.read(body, "$.total.noShowRate")).doubleValue())
        .isEqualTo((double) noShows / (booked - cancelled));
    assertThat(((Number) JsonPath.read(body, "$.total.meanWaitMinutes")).doubleValue())
        .isBetween(0.0, 10.0);
    assertThat(((Number) JsonPath.read(body, "$.total.occupancy")).doubleValue())
        .isBetween(0.0, 1.0);
    assertThat(((Number) JsonPath.read(body, "$.total.meanRating")).doubleValue())
        .isBetween(4.0, 5.0);
    List<String> names = JsonPath.read(body, "$.byStaff[*].fullName");
    assertThat(((Number) JsonPath.read(body, "$.total.meanEstimatedWaitMinutes")).doubleValue())
        .isNotNegative();
    assertThat(((Number) JsonPath.read(body, "$.total.meanEstimationErrorMinutes")).doubleValue())
        .isNotNegative();
    assertThat(names).contains("Maya Chen", "Daniel Brooks");
    List<Integer> bookedByStaff = JsonPath.read(body, "$.byStaff[*].booked");
    assertThat(bookedByStaff.stream().mapToLong(Integer::longValue).sum()).isEqualTo(booked);
  }

  @Test
  void aPeriodWithoutAppointmentsHasZeroCountsAndNoMeasuredFigures() throws Exception {
    LocalDate longAgo = LocalDate.of(2001, 1, 1);

    String body =
        analytics(ownerToken(), longAgo, longAgo.plusDays(6)).getResponse().getContentAsString();

    assertThat((Integer) JsonPath.read(body, "$.total.booked")).isZero();
    assertThat((Object) JsonPath.read(body, "$.total.meanWaitMinutes")).isNull();
    assertThat((Object) JsonPath.read(body, "$.total.meanRating")).isNull();
    assertThat((Object) JsonPath.read(body, "$.total.meanEstimationErrorMinutes")).isNull();
    assertThat(((Number) JsonPath.read(body, "$.total.occupancy")).doubleValue()).isZero();
  }

  @Test
  void aReversedPeriodIsABadRequestAndStaffAreForbidden() throws Exception {
    LocalDate today = LocalDate.now(organizationZone());
    String maya = tokenFor(userIdOf("maya.chen@example.com"), UserRole.STAFF, organizationId());

    assertThat(analytics(ownerToken(), today, today.minusDays(1)).getResponse().getStatus())
        .isEqualTo(400);
    assertThat(analytics(maya, today, today).getResponse().getStatus()).isEqualTo(403);
  }

  private MvcResult analytics(String token, LocalDate from, LocalDate to) throws Exception {
    return mockMvc
        .perform(
            get("/api/v1/organizations/{id}/analytics", organizationId())
                .param("from", from.toString())
                .param("to", to.toString())
                .header("Authorization", "Bearer " + token))
        .andReturn();
  }

  /** Appointments of the organization's services that start in the period; any status if null. */
  private long countStarting(ZoneId zone, LocalDate from, LocalDate to, String status) {
    return jdbcTemplate.queryForObject(
        "SELECT count(*) FROM appointment a JOIN service s ON s.service_id = a.service_id"
            + " WHERE s.org_id = ? AND a.start_time >= ? AND a.start_time < ?"
            + " AND (CAST(? AS varchar) IS NULL OR a.status = ?)",
        Long.class,
        organizationId(),
        Timestamp.from(from.atStartOfDay(zone).toInstant()),
        Timestamp.from(to.plusDays(1).atStartOfDay(zone).toInstant()),
        status,
        status);
  }

  private String ownerToken() {
    return tokenFor(
        userIdOf("hannah.reid@example.com"), UserRole.ORGANIZATION_OWNER, organizationId());
  }

  private ZoneId organizationZone() {
    return ZoneId.of(
        jdbcTemplate.queryForObject(
            "SELECT timezone FROM organization WHERE org_id = ?", String.class, organizationId()));
  }

  private long organizationId() {
    return jdbcTemplate.queryForObject(
        "SELECT org_id FROM app_user WHERE email = 'hannah.reid@example.com'", Long.class);
  }

  private long userIdOf(String email) {
    return jdbcTemplate.queryForObject(
        "SELECT user_id FROM app_user WHERE email = ?", Long.class, email);
  }

  private static String tokenFor(long userId, UserRole role, Long organizationId) {
    AccountResponse account =
        new AccountResponse(
            userId, "Test Account", "test@example.com", null, role, organizationId, null);
    return TestTokens.issuer(Clock.systemUTC()).issue(account).value();
  }
}
