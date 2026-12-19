package com.smartappointment.booking;

import static org.assertj.core.api.Assertions.assertThat;

import com.jayway.jsonpath.JsonPath;
import com.smartappointment.ManagementApi;
import com.smartappointment.ManagementApi.ManagedOrganization;
import com.smartappointment.TestcontainersConfiguration;
import com.smartappointment.notification.NotificationSender;
import java.time.DayOfWeek;
import java.time.LocalDate;
import java.time.ZoneId;
import java.time.temporal.TemporalAdjusters;
import java.util.List;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.context.annotation.Import;
import org.springframework.http.HttpMethod;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.mock.web.MockHttpServletResponse;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;
import org.testcontainers.junit.jupiter.Testcontainers;

/**
 * UC-9, UC-10 and UC-14 end to end on a fresh organization: hours that leave a booking out are
 * refused, the staff member asks instead, and approval cancels that booking.
 */
@SpringBootTest(properties = "spring.flyway.locations=classpath:db/migration,classpath:db/seed")
@AutoConfigureMockMvc
@Import(TestcontainersConfiguration.class)
@Testcontainers(disabledWithoutDocker = true)
class ScheduleChangeIT {

  private static final ZoneId ISTANBUL = ZoneId.of("Europe/Istanbul");
  private static final String FULL_DAY =
      "{\"dayOfWeek\":2,\"startTime\":\"09:00\",\"endTime\":\"17:00\","
          + "\"breakStart\":\"12:00\",\"breakEnd\":\"13:00\"}";
  private static final String MORNING_ONLY =
      "{\"dayOfWeek\":2,\"startTime\":\"09:00\",\"endTime\":\"12:00\"}";

  @Autowired private MockMvc mockMvc;
  @Autowired private JdbcTemplate jdbcTemplate;
  @MockitoBean private NotificationSender notificationSender;

  @Test
  void approvingAShorterDayCancelsTheAfternoonBooking() throws Exception {
    ManagementApi api = new ManagementApi(mockMvc, jdbcTemplate);
    ManagedOrganization organization = api.createOrganization("Schedule Test Clinic");
    long staffUser = organization.staffUserId();
    String hoursPath = "/api/v1/staff/%d/working-hours".formatted(organization.staffId());
    assertThat(api.call(HttpMethod.PUT, hoursPath, staffUser, "[" + FULL_DAY + "]").getStatus())
        .isEqualTo(200);
    long customer = api.newCustomer();
    long morning = book(api, organization, customer, "09:00");
    long afternoon = book(api, organization, customer, "15:00");

    MockHttpServletResponse refused =
        api.call(HttpMethod.PUT, hoursPath, staffUser, "[" + MORNING_ONLY + "]");
    assertThat(refused.getStatus()).isEqualTo(409);
    assertThat(
            (List<Integer>)
                JsonPath.read(
                    refused.getContentAsString(), "$.conflictingAppointments[*].appointmentId"))
        .containsExactly((int) afternoon);

    MockHttpServletResponse requested =
        api.call(
            HttpMethod.POST,
            "/api/v1/staff/%d/schedule-change-requests".formatted(organization.staffId()),
            staffUser,
            "{\"dayOfWeek\":2,\"newStartTime\":\"09:00\",\"newEndTime\":\"12:00\"}");
    assertThat(requested.getStatus()).isEqualTo(201);
    assertThat(
            (Integer)
                JsonPath.read(requested.getContentAsString(), "$.conflictingAppointmentCount"))
        .isEqualTo(1);
    long requestId = ManagementApi.longAt(requested, "$.requestId");
    String decisionPath = "/api/v1/schedule-change-requests/%d/decision".formatted(requestId);

    assertThat(
            api.call(HttpMethod.POST, decisionPath, staffUser, "{\"decision\":\"APPROVED\"}")
                .getStatus())
        .isEqualTo(403);
    MockHttpServletResponse approved =
        api.call(
            HttpMethod.POST,
            decisionPath,
            organization.ownerUserId(),
            "{\"decision\":\"APPROVED\"}");
    assertThat(approved.getStatus()).isEqualTo(200);
    assertThat(statusOf(afternoon)).isEqualTo("CANCELLED");
    assertThat(statusOf(morning)).isEqualTo("BOOKED");
    assertThat(
            api.call(
                    HttpMethod.POST,
                    decisionPath,
                    organization.ownerUserId(),
                    "{\"decision\":\"REJECTED\"}")
                .getStatus())
        .isEqualTo(409);
    assertThat(
            jdbcTemplate.queryForObject(
                "SELECT end_time::text || coalesce(break_start::text, '-') FROM working_hours"
                    + " WHERE staff_id = ? AND day_of_week = 2",
                String.class,
                organization.staffId()))
        .isEqualTo("12:00:00-");
    assertThat(teamSchedule(api, organization)).containsExactly((int) morning);
  }

  @Test
  void workingHoursWithABreakOutsideTheDayAreRejected() throws Exception {
    ManagementApi api = new ManagementApi(mockMvc, jdbcTemplate);
    ManagedOrganization organization = api.createOrganization("Validation Test Clinic");
    String badBreak =
        "[{\"dayOfWeek\":3,\"startTime\":\"09:00\",\"endTime\":\"12:00\","
            + "\"breakStart\":\"13:00\",\"breakEnd\":\"14:00\"}]";

    MockHttpServletResponse response =
        api.call(
            HttpMethod.PUT,
            "/api/v1/staff/%d/working-hours".formatted(organization.staffId()),
            organization.ownerUserId(),
            badBreak);

    assertThat(response.getStatus()).isEqualTo(400);
  }

  private List<Integer> teamSchedule(ManagementApi api, ManagedOrganization organization)
      throws Exception {
    LocalDate tuesday = nextTuesday();
    MockHttpServletResponse response =
        api.call(
            HttpMethod.GET,
            "/api/v1/organizations/%d/appointments?from=%s&to=%s"
                .formatted(organization.organizationId(), tuesday, tuesday),
            organization.ownerUserId(),
            null);
    assertThat(response.getStatus()).isEqualTo(200);
    return JsonPath.read(response.getContentAsString(), "$[*].appointmentId");
  }

  private long book(
      ManagementApi api, ManagedOrganization organization, long customer, String localTime)
      throws Exception {
    String start =
        nextTuesday()
            .atTime(java.time.LocalTime.parse(localTime))
            .atZone(ISTANBUL)
            .toOffsetDateTime()
            .toString();
    MockHttpServletResponse booked =
        api.call(
            HttpMethod.POST,
            "/api/v1/appointments",
            customer,
            "{\"serviceId\":%d,\"staffId\":%d,\"start\":\"%s\"}"
                .formatted(organization.serviceId(), organization.staffId(), start));
    assertThat(booked.getStatus()).isEqualTo(201);
    return ManagementApi.longAt(booked, "$.appointmentId");
  }

  private String statusOf(long appointmentId) {
    return jdbcTemplate.queryForObject(
        "SELECT status FROM appointment WHERE appt_id = ?", String.class, appointmentId);
  }

  private static LocalDate nextTuesday() {
    return LocalDate.now(ISTANBUL).with(TemporalAdjusters.next(DayOfWeek.TUESDAY));
  }
}
