package com.smartappointment.catalog;

import static org.assertj.core.api.Assertions.assertThat;

import com.jayway.jsonpath.JsonPath;
import com.smartappointment.ManagementApi;
import com.smartappointment.TestcontainersConfiguration;
import java.time.DayOfWeek;
import java.time.LocalDate;
import java.time.ZoneId;
import java.time.temporal.TemporalAdjusters;
import java.util.List;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.context.annotation.Import;
import org.springframework.http.HttpMethod;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.mock.web.MockHttpServletResponse;
import org.springframework.test.web.servlet.MockMvc;
import org.testcontainers.junit.jupiter.Testcontainers;

/** The owner's waiting estimate settings (ADR-0023) and what customers see because of them. */
@SpringBootTest(properties = "spring.flyway.locations=classpath:db/migration,classpath:db/seed")
@AutoConfigureMockMvc
@Import(TestcontainersConfiguration.class)
@Testcontainers(disabledWithoutDocker = true)
class WaitingEstimateIT {

  private static final String DEFAULTS = "{\"lastServiceWeight\":0.05,\"trainingServices\":30}";

  @Autowired private MockMvc mockMvc;
  @Autowired private JdbcTemplate jdbcTemplate;

  private ManagementApi api;
  private long owner;
  private long customer;
  private String path;
  private long completedAdvisingServices;

  @BeforeEach
  void setUp() {
    api = new ManagementApi(mockMvc, jdbcTemplate);
    owner = api.userIdOf("hannah.reid@example.com");
    customer = api.userIdOf("alex.morgan@example.com");
    path =
        "/api/v1/organizations/%d/waiting-estimate"
            .formatted(number("SELECT org_id FROM app_user WHERE user_id = " + owner));
    completedAdvisingServices =
        number("SELECT completed_count FROM service WHERE name = 'Academic advising'");
  }

  @AfterEach
  void restoreTheDefaults() throws Exception {
    api.call(HttpMethod.PUT, path, owner, DEFAULTS);
    setCompletedAdvisingServices(completedAdvisingServices);
  }

  @Test
  void theOwnerSeesWhatEachServiceHasLearned() throws Exception {
    String estimate = api.call(HttpMethod.GET, path, owner, null).getContentAsString();

    assertThat(decimal(estimate, "$.lastServiceWeight")).isEqualTo(0.05);
    assertThat((Integer) JsonPath.read(estimate, "$.trainingServices")).isEqualTo(30);
    assertThat((String) JsonPath.read(estimate, "$.services[0].serviceName"))
        .isEqualTo("Academic advising");
    assertThat((Boolean) JsonPath.read(estimate, "$.services[0].isEstimateReady")).isTrue();
    assertThat(decimal(estimate, "$.services[0].meanDurationMinutes")).isBetween(26.0, 38.0);
    assertThat(decimal(estimate, "$.services[0].servicesPerHour")).isBetween(1.5, 2.4);
    assertThat((String) JsonPath.read(estimate, "$.services[0].distribution"))
        .isIn("GAMMA", "LOGNORMAL");
    assertThat(decimal(estimate, "$.services[0].noShowRate")).isBetween(0.15, 0.25);
    assertThat((String) JsonPath.read(estimate, "$.services[1].distribution"))
        .isEqualTo("LOGNORMAL");
  }

  @Test
  void aLongerTrainingHidesTheEstimatesAndRanksStaffByTheirBookings() throws Exception {
    assertThat(adviceForNextMonday()).doesNotContain("Fewest bookings");
    setCompletedAdvisingServices(100);

    String settings = "{\"lastServiceWeight\":0.1,\"trainingServices\":500}";
    assertThat(api.call(HttpMethod.PUT, path, owner, settings).getStatus()).isEqualTo(200);

    String estimate = api.call(HttpMethod.GET, path, owner, null).getContentAsString();
    assertThat((Boolean) JsonPath.read(estimate, "$.services[0].isEstimateReady")).isFalse();
    String options = adviceForNextMonday();
    assertThat((List<Object>) JsonPath.read(options, "$[*].estimatedWaitMinutes"))
        .containsOnlyNulls();
    assertThat((String) JsonPath.read(options, "$[0].recommendationReason"))
        .isEqualTo("Fewest bookings");
    assertThat((Integer) JsonPath.read(options, "$[0].bookedSlots"))
        .isLessThanOrEqualTo(JsonPath.read(options, "$[1].bookedSlots"));
  }

  @Test
  void aServiceWithoutCompletedAppointmentsHasNoDistributionYet() throws Exception {
    setCompletedAdvisingServices(0);

    String estimate = api.call(HttpMethod.GET, path, owner, null).getContentAsString();

    assertThat((Boolean) JsonPath.read(estimate, "$.services[0].isEstimateReady")).isFalse();
    assertThat((Object) JsonPath.read(estimate, "$.services[0].distribution")).isNull();
  }

  @Test
  void onlyTheOwnerReadsOrChangesTheSettings() throws Exception {
    assertThat(api.call(HttpMethod.GET, path, customer, null).getStatus()).isEqualTo(403);
    assertThat(api.call(HttpMethod.PUT, path, customer, DEFAULTS).getStatus()).isEqualTo(403);
    assertThat(
            api.call(HttpMethod.PUT, path, api.userIdOf("maya.chen@example.com"), DEFAULTS)
                .getStatus())
        .isEqualTo(403);
  }

  @Test
  void settingsOutsideTheContractAreRejected() throws Exception {
    assertThat(putStatus("{\"lastServiceWeight\":0,\"trainingServices\":30}")).isEqualTo(400);
    assertThat(putStatus("{\"lastServiceWeight\":0.6,\"trainingServices\":30}")).isEqualTo(400);
    assertThat(putStatus("{\"lastServiceWeight\":0.05,\"trainingServices\":4}")).isEqualTo(400);
    assertThat(putStatus("{\"lastServiceWeight\":0.05}")).isEqualTo(400);
  }

  @Test
  void theOwnerChangesAStaffPictureAndCustomersSeeIt() throws Exception {
    long daniel =
        number(
            "SELECT s.staff_id FROM staff s JOIN app_user u ON u.user_id = s.user_id"
                + " WHERE u.email = 'daniel.brooks@example.com'");
    String staffPath = "/api/v1/staff/" + daniel;

    assertThat(patch(staffPath, "{\"photoUrl\":\"javascript:alert(1)\"}").getStatus())
        .isEqualTo(400);
    assertThat(patch(staffPath, "{\"photoUrl\":\"//example.com/a.svg\"}").getStatus())
        .isEqualTo(400);
    assertThat(patch(staffPath, "{\"photoUrl\":\"/staff/other.svg\"}").getStatus()).isEqualTo(200);
    assertThat((List<String>) JsonPath.read(adviceForNextMonday(), "$[*].photoUrl"))
        .contains("/staff/other.svg", "/staff/maya-chen.jpg");
    MockHttpServletResponse removed = patch(staffPath, "{\"photoUrl\":\"\"}");
    assertThat((Object) JsonPath.read(removed.getContentAsString(), "$.photoUrl")).isNull();
    patch(staffPath, "{\"photoUrl\":\"/staff/daniel-brooks.jpg\"}");
  }

  private void setCompletedAdvisingServices(long completed) {
    jdbcTemplate.update(
        "UPDATE service SET completed_count = ? WHERE name = 'Academic advising'", completed);
  }

  private int putStatus(String settings) throws Exception {
    return api.call(HttpMethod.PUT, path, owner, settings).getStatus();
  }

  private MockHttpServletResponse patch(String staffPath, String change) throws Exception {
    return api.call(HttpMethod.PATCH, staffPath, owner, change);
  }

  private String adviceForNextMonday() throws Exception {
    LocalDate nextMonday =
        LocalDate.now(ZoneId.of("Asia/Nicosia")).with(TemporalAdjusters.next(DayOfWeek.MONDAY));
    long advising = number("SELECT service_id FROM service WHERE name = 'Academic advising'");
    return api.call(
            HttpMethod.GET,
            "/api/v1/services/%d/staff-recommendations?date=%s".formatted(advising, nextMonday),
            customer,
            null)
        .getContentAsString();
  }

  private static double decimal(String json, String jsonPath) {
    return ((Number) JsonPath.read(json, jsonPath)).doubleValue();
  }

  private long number(String query) {
    return jdbcTemplate.queryForObject(query, Long.class);
  }
}
