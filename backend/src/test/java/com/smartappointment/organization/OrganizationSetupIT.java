package com.smartappointment.organization;

import static org.assertj.core.api.Assertions.assertThat;
import static org.awaitility.Awaitility.await;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.atLeastOnce;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;

import com.jayway.jsonpath.JsonPath;
import com.smartappointment.ManagementApi;
import com.smartappointment.ManagementApi.ManagedOrganization;
import com.smartappointment.TestcontainersConfiguration;
import com.smartappointment.notification.DeliveryResult;
import com.smartappointment.notification.EmailMessage;
import com.smartappointment.notification.NotificationSender;
import java.time.Duration;
import java.util.List;
import java.util.regex.Matcher;
import java.util.regex.Pattern;
import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.context.annotation.Import;
import org.springframework.http.HttpMethod;
import org.springframework.http.MediaType;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.mock.web.MockHttpServletResponse;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;
import org.testcontainers.junit.jupiter.Testcontainers;

/**
 * UC-11 to UC-13 and UC-16 end to end: the admin creates an organization, its owner gets a
 * temporary password by e-mail (ADR-0020) and sets up services, rules and staff.
 */
@SpringBootTest(properties = "spring.flyway.locations=classpath:db/migration,classpath:db/seed")
@AutoConfigureMockMvc
@Import(TestcontainersConfiguration.class)
@Testcontainers(disabledWithoutDocker = true)
class OrganizationSetupIT {

  private static final Pattern TEMPORARY_PASSWORD = Pattern.compile("Temporary password: (\\S+)");

  @Autowired private MockMvc mockMvc;
  @Autowired private JdbcTemplate jdbcTemplate;
  @MockitoBean private NotificationSender notificationSender;

  @Test
  void theNewOwnerSignsInWithTheMailedPasswordAndSetsUpTheOrganization() throws Exception {
    when(notificationSender.send(any())).thenReturn(DeliveryResult.delivered("250 OK"));
    ManagementApi api = new ManagementApi(mockMvc, jdbcTemplate);
    ManagedOrganization organization = api.createOrganization("Setup Test Clinic");
    String ownerEmail =
        jdbcTemplate.queryForObject(
            "SELECT email FROM app_user WHERE user_id = ?",
            String.class,
            organization.ownerUserId());

    assertThat(signIn(ownerEmail, mailedPassword(ownerEmail)).getStatus()).isEqualTo(200);
    MockHttpServletResponse rule =
        api.call(
            HttpMethod.PUT,
            "/api/v1/services/%d/rule".formatted(organization.serviceId()),
            organization.ownerUserId(),
            "{\"maxAdvanceDays\":30,\"maxActivePerUser\":2}");
    assertThat(rule.getStatus()).isEqualTo(200);
    assertThat((Integer) JsonPath.read(rule.getContentAsString(), "$.maxActivePerUser"))
        .isEqualTo(2);
    MockHttpServletResponse staff =
        api.call(
            HttpMethod.GET,
            "/api/v1/organizations/%d/staff".formatted(organization.organizationId()),
            organization.ownerUserId(),
            null);
    assertThat(staff.getStatus()).isEqualTo(200);
    assertThat((List<Integer>) JsonPath.read(staff.getContentAsString(), "$[0].serviceIds"))
        .containsExactly((int) organization.serviceId());
  }

  @Test
  void onlyTheAdminChangesOwnerFieldsAndOnlyTheOwnerEditsTheProfile() throws Exception {
    when(notificationSender.send(any())).thenReturn(DeliveryResult.delivered("250 OK"));
    ManagementApi api = new ManagementApi(mockMvc, jdbcTemplate);
    ManagedOrganization organization = api.createOrganization("Permission Test Clinic");
    String path = "/api/v1/organizations/" + organization.organizationId();
    long otherOwner = api.userIdOf("hannah.reid@example.com");
    long admin = api.userIdOf("admin@example.com");

    assertThat(api.call(HttpMethod.PATCH, path, otherOwner, "{\"name\":\"X\"}").getStatus())
        .isEqualTo(403);
    assertThat(
            api.call(HttpMethod.PATCH, path, organization.ownerUserId(), "{\"isActive\":false}")
                .getStatus())
        .isEqualTo(403);
    assertThat(
            api.call(HttpMethod.PATCH, path, organization.ownerUserId(), "{\"name\":\"Renamed\"}")
                .getStatus())
        .isEqualTo(200);
    assertThat(api.call(HttpMethod.GET, "/api/v1/organizations", otherOwner, null).getStatus())
        .isEqualTo(403);
    MockHttpServletResponse listed =
        api.call(HttpMethod.GET, "/api/v1/organizations?query=olivia", admin, null);
    assertThat(listed.getStatus()).isEqualTo(200);
    assertThat((List<String>) JsonPath.read(listed.getContentAsString(), "$.content[*].name"))
        .contains("Renamed");
  }

  @Test
  void theOwnerSetsAndRemovesTheLogo() throws Exception {
    when(notificationSender.send(any())).thenReturn(DeliveryResult.delivered("250 OK"));
    ManagementApi api = new ManagementApi(mockMvc, jdbcTemplate);
    ManagedOrganization organization = api.createOrganization("Logo Test Clinic");
    String path = "/api/v1/organizations/" + organization.organizationId();
    long owner = organization.ownerUserId();

    MockHttpServletResponse saved =
        api.call(HttpMethod.PATCH, path, owner, "{\"logoUrl\":\"/organizations/clinic.svg\"}");
    assertThat((String) JsonPath.read(saved.getContentAsString(), "$.logoUrl"))
        .isEqualTo("/organizations/clinic.svg");
    assertThat(
            api.call(HttpMethod.PATCH, path, owner, "{\"logoUrl\":\"http://example.com/a.png\"}")
                .getStatus())
        .isEqualTo(400);
    MockHttpServletResponse removed = api.call(HttpMethod.PATCH, path, owner, "{\"logoUrl\":\"\"}");
    assertThat((String) JsonPath.read(removed.getContentAsString(), "$.logoUrl")).isNull();
  }

  private String mailedPassword(String email) {
    ArgumentCaptor<EmailMessage> mail = ArgumentCaptor.forClass(EmailMessage.class);
    return await()
        .atMost(Duration.ofSeconds(10))
        .until(
            () -> {
              verify(notificationSender, atLeastOnce()).send(mail.capture());
              return mail.getAllValues().stream()
                  .filter(message -> message.to().equals(email))
                  .map(message -> TEMPORARY_PASSWORD.matcher(message.body()))
                  .filter(Matcher::find)
                  .map(matcher -> matcher.group(1))
                  .findFirst()
                  .orElse(null);
            },
            password -> password != null);
  }

  private MockHttpServletResponse signIn(String email, String password) throws Exception {
    return mockMvc
        .perform(
            post("/api/v1/auth/login")
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"email\":\"%s\",\"password\":\"%s\"}".formatted(email, password)))
        .andReturn()
        .getResponse();
  }
}
