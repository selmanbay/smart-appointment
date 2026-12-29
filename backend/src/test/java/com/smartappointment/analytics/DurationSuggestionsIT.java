package com.smartappointment.analytics;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;

import com.jayway.jsonpath.JsonPath;
import com.smartappointment.TestTokens;
import com.smartappointment.TestcontainersConfiguration;
import com.smartappointment.auth.UserRole;
import com.smartappointment.auth.dto.AccountResponse;
import java.time.Clock;
import java.util.List;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.context.annotation.Import;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;
import org.springframework.transaction.annotation.Transactional;
import org.testcontainers.junit.jupiter.Testcontainers;

/**
 * listDurationSuggestions against PostgreSQL: completed appointments of the organization's own
 * services, with the service times that were recorded.
 */
@SpringBootTest(properties = "spring.flyway.locations=classpath:db/migration,classpath:db/seed")
@AutoConfigureMockMvc
@Import(TestcontainersConfiguration.class)
@Testcontainers(disabledWithoutDocker = true)
@Transactional
class DurationSuggestionsIT {

  private static final int COMPLETED = 40;

  @Autowired private MockMvc mockMvc;
  @Autowired private JdbcTemplate jdbcTemplate;
  private Long serviceId;

  @BeforeEach
  void addAServiceOfThirtyMinutes() {
    serviceId =
        jdbcTemplate.queryForObject(
            "INSERT INTO service (org_id, name, expected_duration_min)"
                + " VALUES (?, 'Thesis meeting', 30) RETURNING service_id",
            Long.class,
            organizationId());
  }

  @Test
  void appointmentsThatRunOverLeadToALongerDuration() throws Exception {
    completeAppointments(34);

    String body = suggestions(ownerToken()).getResponse().getContentAsString();

    String own = "$[?(@.serviceId == " + serviceId + ")]";
    assertThat((List<Integer>) JsonPath.read(body, own + ".measuredAppointments"))
        .containsExactly(COMPLETED);
    assertThat((List<Integer>) JsonPath.read(body, own + ".current.durationMinutes"))
        .containsExactly(30);
    assertThat((List<Integer>) JsonPath.read(body, own + ".suggested.durationMinutes"))
        .containsExactly(35);
  }

  @Test
  void appointmentsThatFitTheirSlotLeadToNothing() throws Exception {
    completeAppointments(29);

    String body = suggestions(ownerToken()).getResponse().getContentAsString();

    assertThat((List<Integer>) JsonPath.read(body, "$[*].serviceId"))
        .doesNotContain(serviceId.intValue());
  }

  @Test
  void staffAreForbidden() throws Exception {
    String maya = tokenFor(userIdOf("maya.chen@example.com"), UserRole.STAFF, organizationId());

    assertThat(suggestions(maya).getResponse().getStatus()).isEqualTo(403);
  }

  /** One appointment a day, so that they cannot overlap for the staff member. */
  private void completeAppointments(int actualMinutes) {
    jdbcTemplate.update(
        "INSERT INTO appointment (customer_id, staff_id, service_id, start_time, end_time, status,"
            + " service_start_at, service_end_at)"
            + " SELECT ?, ?, ?,"
            + " start_at, start_at + interval '30 minutes', 'COMPLETED',"
            + " start_at, start_at + make_interval(mins => ?)"
            + " FROM (SELECT date_trunc('day', now()) - make_interval(days => day)"
            + " + interval '3 hours' AS start_at FROM generate_series(1, ?) AS day) AS days",
        userIdOf("hannah.reid@example.com"),
        staffIdOf("maya.chen@example.com"),
        serviceId,
        actualMinutes,
        COMPLETED);
  }

  private MvcResult suggestions(String token) throws Exception {
    return mockMvc
        .perform(
            get("/api/v1/organizations/{id}/duration-suggestions", organizationId())
                .header("Authorization", "Bearer " + token))
        .andReturn();
  }

  private String ownerToken() {
    return tokenFor(
        userIdOf("hannah.reid@example.com"), UserRole.ORGANIZATION_OWNER, organizationId());
  }

  private long organizationId() {
    return jdbcTemplate.queryForObject(
        "SELECT org_id FROM app_user WHERE email = 'hannah.reid@example.com'", Long.class);
  }

  private long userIdOf(String email) {
    return jdbcTemplate.queryForObject(
        "SELECT user_id FROM app_user WHERE email = ?", Long.class, email);
  }

  private long staffIdOf(String email) {
    return jdbcTemplate.queryForObject(
        "SELECT staff_id FROM staff WHERE user_id = ?", Long.class, userIdOf(email));
  }

  private static String tokenFor(long userId, UserRole role, Long organizationId) {
    AccountResponse account =
        new AccountResponse(
            userId, "Test Account", "test@example.com", null, role, organizationId, null);
    return TestTokens.issuer(Clock.systemUTC()).issue(account).value();
  }
}
