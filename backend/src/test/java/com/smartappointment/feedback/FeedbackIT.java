package com.smartappointment.feedback;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;

import com.jayway.jsonpath.JsonPath;
import com.smartappointment.TestTokens;
import com.smartappointment.TestcontainersConfiguration;
import com.smartappointment.auth.UserRole;
import com.smartappointment.auth.dto.AccountResponse;
import java.time.Clock;
import java.util.List;
import java.util.Map;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.context.annotation.Import;
import org.springframework.http.MediaType;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;
import org.testcontainers.junit.jupiter.Testcontainers;

/**
 * UC-7 and UC-15 against PostgreSQL and the demo data: a customer rates a completed appointment
 * once, and the owner reads it back with the staff and service names.
 */
@SpringBootTest(properties = "spring.flyway.locations=classpath:db/migration,classpath:db/seed")
@AutoConfigureMockMvc
@Import(TestcontainersConfiguration.class)
@Testcontainers(disabledWithoutDocker = true)
class FeedbackIT {

  @Autowired private MockMvc mockMvc;
  @Autowired private JdbcTemplate jdbcTemplate;

  @Test
  void theCustomerRatesACompletedAppointmentOnceAndTheOwnerSeesIt() throws Exception {
    Map<String, Object> unrated = unratedCompletedAppointment();
    long appointmentId = ((Number) unrated.get("appt_id")).longValue();
    String customer = tokenFor((Long) unrated.get("customer_id"), UserRole.CUSTOMER, null);

    MvcResult saved = rate(customer, appointmentId, "{\"rating\":2,\"comment\":\"Started late\"}");
    assertThat(saved.getResponse().getStatus()).isEqualTo(201);
    String body = saved.getResponse().getContentAsString();
    assertThat((Integer) JsonPath.read(body, "$.rating")).isEqualTo(2);
    assertThat((String) JsonPath.read(body, "$.serviceName")).isNotBlank();
    assertThat((String) JsonPath.read(body, "$.staffName")).isNotBlank();

    assertThat(rate(customer, appointmentId, "{\"rating\":5}").getResponse().getStatus())
        .isEqualTo(409);

    String owner = tokenFor(userIdOf("hannah.reid@example.com"), UserRole.ORGANIZATION_OWNER, 1L);
    String page =
        mockMvc
            .perform(
                get("/api/v1/organizations/{id}/feedback", organizationId())
                    .param("staffId", String.valueOf(unrated.get("staff_id")))
                    .header("Authorization", "Bearer " + owner))
            .andReturn()
            .getResponse()
            .getContentAsString();
    List<Integer> ids = JsonPath.read(page, "$.content[*].appointmentId");
    assertThat(ids.getFirst().longValue()).isEqualTo(appointmentId);
    assertThat((Integer) JsonPath.read(page, "$.page.size")).isEqualTo(20);
  }

  @Test
  void anotherCustomerCannotRateIt() throws Exception {
    long appointmentId = ((Number) unratedCompletedAppointment().get("appt_id")).longValue();
    String stranger = tokenFor(userIdOf("admin@example.com"), UserRole.CUSTOMER, null);

    assertThat(rate(stranger, appointmentId, "{\"rating\":5}").getResponse().getStatus())
        .isEqualTo(403);
  }

  @Test
  void aBookedAppointmentCannotBeRatedYet() throws Exception {
    Map<String, Object> booked =
        jdbcTemplate.queryForMap(
            "SELECT appt_id, customer_id FROM appointment WHERE status = 'BOOKED'"
                + " ORDER BY appt_id LIMIT 1");
    String customer = tokenFor((Long) booked.get("customer_id"), UserRole.CUSTOMER, null);

    MvcResult result =
        rate(customer, ((Number) booked.get("appt_id")).longValue(), "{\"rating\":5}");
    assertThat(result.getResponse().getStatus()).isEqualTo(409);
    assertThat((String) JsonPath.read(result.getResponse().getContentAsString(), "$.code"))
        .isEqualTo("NOT_COMPLETED");
  }

  @Test
  void aStaffMemberCannotReadTheOrganizationsFeedback() throws Exception {
    String maya = tokenFor(userIdOf("maya.chen@example.com"), UserRole.STAFF, 1L);

    int status =
        mockMvc
            .perform(
                get("/api/v1/organizations/{id}/feedback", organizationId())
                    .header("Authorization", "Bearer " + maya))
            .andReturn()
            .getResponse()
            .getStatus();
    assertThat(status).isEqualTo(403);
  }

  private MvcResult rate(String token, long appointmentId, String body) throws Exception {
    return mockMvc
        .perform(
            post("/api/v1/appointments/{id}/feedback", appointmentId)
                .header("Authorization", "Bearer " + token)
                .contentType(MediaType.APPLICATION_JSON)
                .content(body))
        .andReturn();
  }

  /** The demo data leaves every third completed appointment without a rating. */
  private Map<String, Object> unratedCompletedAppointment() {
    return jdbcTemplate.queryForMap(
        "SELECT a.appt_id, a.customer_id, a.staff_id FROM appointment a"
            + " WHERE a.status = 'COMPLETED'"
            + " AND NOT EXISTS (SELECT 1 FROM feedback f WHERE f.appt_id = a.appt_id)"
            + " ORDER BY a.appt_id DESC LIMIT 1");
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
