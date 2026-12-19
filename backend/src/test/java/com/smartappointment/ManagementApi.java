package com.smartappointment;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.request;

import com.jayway.jsonpath.JsonPath;
import com.smartappointment.auth.UserRole;
import com.smartappointment.auth.dto.AccountResponse;
import java.time.Clock;
import java.util.UUID;
import org.springframework.http.HttpMethod;
import org.springframework.http.MediaType;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.mock.web.MockHttpServletResponse;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;

/**
 * Calls the management endpoints for integration tests and builds a fresh organization through
 * them, so a test never changes the demo organization other tests rely on.
 */
public record ManagementApi(MockMvc mockMvc, JdbcTemplate jdbcTemplate) {

  /** An organization with one owner, one service and one staff member offering it. */
  public record ManagedOrganization(
      long organizationId, long ownerUserId, long serviceId, long staffId, long staffUserId) {}

  public ManagedOrganization createOrganization(String name) throws Exception {
    String ownerEmail = uniqueEmail("owner");
    MockHttpServletResponse created =
        call(
            HttpMethod.POST,
            "/api/v1/organizations",
            userIdOf("admin@example.com"),
            """
            {"name":"%s","timezone":"Europe/Istanbul",
             "owner":{"fullName":"Olivia Owner","email":"%s"}}\
            """
                .formatted(name, ownerEmail));
    assertThat(created.getStatus()).isEqualTo(201);
    long organizationId = longAt(created, "$.organizationId");
    long ownerUserId = userIdOf(ownerEmail);
    long serviceId =
        longAt(
            call(
                HttpMethod.POST,
                "/api/v1/organizations/%d/services".formatted(organizationId),
                ownerUserId,
                "{\"name\":\"Consultation\",\"expectedDurationMinutes\":30}"),
            "$.serviceId");
    MockHttpServletResponse staff =
        call(
            HttpMethod.POST,
            "/api/v1/organizations/%d/staff".formatted(organizationId),
            ownerUserId,
            "{\"fullName\":\"Sam Staff\",\"email\":\"%s\",\"title\":\"Advisor\"}"
                .formatted(uniqueEmail("staff")));
    assertThat(staff.getStatus()).isEqualTo(201);
    long staffId = longAt(staff, "$.staffId");
    assertThat(
            call(
                    HttpMethod.PUT,
                    "/api/v1/staff/%d/services".formatted(staffId),
                    ownerUserId,
                    "{\"serviceIds\":[%d]}".formatted(serviceId))
                .getStatus())
        .isEqualTo(204);
    return new ManagedOrganization(
        organizationId, ownerUserId, serviceId, staffId, longAt(staff, "$.userId"));
  }

  public MockHttpServletResponse call(HttpMethod method, String path, long userId, String body)
      throws Exception {
    MockHttpServletRequestBuilder builder =
        request(method, path).header("Authorization", "Bearer " + tokenFor(userId));
    if (body != null) {
      builder.contentType(MediaType.APPLICATION_JSON).content(body);
    }
    return mockMvc.perform(builder).andReturn().getResponse();
  }

  public long userIdOf(String email) {
    return jdbcTemplate.queryForObject(
        "SELECT user_id FROM app_user WHERE email = ?", Long.class, email);
  }

  public long newCustomer() {
    return jdbcTemplate.queryForObject(
        "INSERT INTO app_user (full_name, email, password_hash, role)"
            + " VALUES ('Casey Customer', ?, '{bcrypt}not-used', 'CUSTOMER') RETURNING user_id",
        Long.class,
        uniqueEmail("customer"));
  }

  public static long longAt(MockHttpServletResponse response, String path) throws Exception {
    return ((Number) JsonPath.read(response.getContentAsString(), path)).longValue();
  }

  public static String uniqueEmail(String prefix) {
    return prefix + "." + UUID.randomUUID() + "@example.com";
  }

  /** Roles come from the database, not the token, so any role works here. */
  private static String tokenFor(long userId) {
    AccountResponse account =
        new AccountResponse(
            userId, "Test", "test@example.com", null, UserRole.CUSTOMER, null, null);
    return TestTokens.issuer(Clock.systemUTC()).issue(account).value();
  }
}
