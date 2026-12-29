package com.smartappointment;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.within;

import java.nio.charset.StandardCharsets;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.context.annotation.Import;
import org.springframework.core.io.ClassPathResource;
import org.springframework.jdbc.core.JdbcTemplate;
import org.testcontainers.junit.jupiter.Testcontainers;

/** Loads the local demo data (db/seed) into PostgreSQL and checks what the MVP demo relies on. */
@SpringBootTest(properties = "spring.flyway.locations=classpath:db/migration,classpath:db/seed")
@Import(TestcontainersConfiguration.class)
@Testcontainers(disabledWithoutDocker = true)
class DemoDataIT {

  private static final String DEMO_ORGANIZATION = "Northbridge University · Student Services";

  @Test
  void createsTheDemoOrganizationAccountsAndCatalog(@Autowired JdbcTemplate jdbcTemplate) {
    assertThat(
            count(
                jdbcTemplate,
                "SELECT count(*) FROM organization WHERE name = ?",
                DEMO_ORGANIZATION))
        .isEqualTo(1);
    // Admin, owner, 5 staff and 120 customers plus 4 simple logins (customer, staff, owner,
    // admin2).
    assertThat(count(jdbcTemplate, "SELECT count(*) FROM app_user")).isEqualTo(131);
    assertThat(count(jdbcTemplate, "SELECT count(*) FROM staff")).isEqualTo(6);
    assertThat(count(jdbcTemplate, "SELECT count(*) FROM service")).isEqualTo(2);
    assertThat(count(jdbcTemplate, "SELECT count(*) FROM appointment_rule")).isEqualTo(2);
    assertThat(count(jdbcTemplate, "SELECT count(*) FROM working_hours")).isEqualTo(30);
  }

  @Test
  void createsHistoryWithRecordedServiceTimesAndUpcomingBookings(
      @Autowired JdbcTemplate jdbcTemplate) {
    assertThat(
            count(
                jdbcTemplate,
                "SELECT count(*) FROM appointment WHERE status = 'COMPLETED'"
                    + " AND service_start_at IS NOT NULL AND service_end_at > service_start_at"))
        .isPositive();
    assertThat(
            count(
                jdbcTemplate,
                "SELECT count(*) FROM appointment WHERE status = 'BOOKED' AND start_time > now()"))
        .isPositive();
    assertThat(count(jdbcTemplate, "SELECT count(*) FROM feedback")).isPositive();
  }

  @Test
  void historyFollowsTheRatesOfThePublicDataSets(@Autowired JdbcTemplate jdbcTemplate) {
    String logSpread =
        "SELECT sqrt(mean_squared_log_duration - mean_log_duration ^ 2) FROM service WHERE name = ?";
    String noShowShare =
        "SELECT sum(no_show_count)::float / sum(no_show_count + completed_count) FROM service";

    assertThat(jdbcTemplate.queryForObject(logSpread, Double.class, "Academic advising"))
        .isCloseTo(0.44, within(0.04));
    assertThat(jdbcTemplate.queryForObject(logSpread, Double.class, "Document request"))
        .isCloseTo(0.87, within(0.08));
    assertThat(jdbcTemplate.queryForObject(noShowShare, Double.class))
        .isCloseTo(0.20, within(0.03));
  }

  @Test
  void upcomingBookingsRespectMaxActivePerUserAndLeaveTheDemoCustomerRoomToBook(
      @Autowired JdbcTemplate jdbcTemplate) {
    String activeBookingsPerCustomerAndService =
        "SELECT a.customer_id, a.service_id, count(*) AS active, r.max_active_per_user"
            + " FROM appointment a JOIN appointment_rule r ON r.service_id = a.service_id"
            + " WHERE a.status IN ('BOOKED', 'CHECKED_IN', 'IN_SERVICE')"
            + " GROUP BY a.customer_id, a.service_id, r.max_active_per_user";

    assertThat(
            count(
                jdbcTemplate,
                "SELECT count(*) FROM ("
                    + activeBookingsPerCustomerAndService
                    + ") AS active"
                    + " WHERE active.active > active.max_active_per_user"))
        .isZero();
    assertThat(
            count(
                jdbcTemplate,
                "SELECT count(*) FROM ("
                    + activeBookingsPerCustomerAndService
                    + ") AS active"
                    + " JOIN app_user u ON u.user_id = active.customer_id"
                    + " WHERE u.email = 'alex.morgan@example.com'"
                    + " AND active.active < active.max_active_per_user"))
        .isEqualTo(1);
  }

  @Test
  void runningTheSeedAgainChangesNothing(@Autowired JdbcTemplate jdbcTemplate) throws Exception {
    long appointmentsBefore = count(jdbcTemplate, "SELECT count(*) FROM appointment");
    String seed =
        new ClassPathResource("db/seed/R__demo_data.sql")
            .getContentAsString(StandardCharsets.UTF_8);

    jdbcTemplate.execute(seed);

    assertThat(count(jdbcTemplate, "SELECT count(*) FROM appointment"))
        .isEqualTo(appointmentsBefore);
    assertThat(count(jdbcTemplate, "SELECT count(*) FROM organization")).isEqualTo(1);
  }

  private static long count(JdbcTemplate jdbcTemplate, String sql, Object... arguments) {
    Long result = jdbcTemplate.queryForObject(sql, Long.class, arguments);
    return result == null ? 0 : result;
  }
}
