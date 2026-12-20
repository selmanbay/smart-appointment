package com.smartappointment.auth;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;

import com.jayway.jsonpath.JsonPath;
import com.smartappointment.TestcontainersConfiguration;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.context.annotation.Import;
import org.springframework.http.MediaType;
import org.springframework.mock.web.MockHttpServletResponse;
import org.springframework.test.web.servlet.MockMvc;
import org.testcontainers.junit.jupiter.Testcontainers;

/** The simple demo logins of db/seed sign in through the real login endpoint (UC-2). */
@SpringBootTest(properties = "spring.flyway.locations=classpath:db/migration,classpath:db/seed")
@AutoConfigureMockMvc
@Import(TestcontainersConfiguration.class)
@Testcontainers(disabledWithoutDocker = true)
class SimpleDemoLoginsIT {

  private static final String DEMO_PASSWORD = "123456";

  @Autowired private MockMvc mockMvc;

  @Test
  void everySimpleDemoLoginSignsInWithItsRole() throws Exception {
    assertRole("customer@example.com", "CUSTOMER");
    assertRole("owner@example.com", "ORGANIZATION_OWNER");
    assertRole("admin2@example.com", "SYSTEM_ADMIN");
    MockHttpServletResponse staff = login("staff@example.com", DEMO_PASSWORD);
    assertThat(staff.getStatus()).isEqualTo(200);
    assertThat((String) JsonPath.read(staff.getContentAsString(), "$.account.role"))
        .isEqualTo("STAFF");
    assertThat((Object) JsonPath.read(staff.getContentAsString(), "$.account.staffId")).isNotNull();
  }

  @Test
  void aWrongPasswordIsStillRejected() throws Exception {
    assertThat(login("customer@example.com", "1234567").getStatus()).isEqualTo(401);
  }

  private void assertRole(String email, String role) throws Exception {
    MockHttpServletResponse response = login(email, DEMO_PASSWORD);
    assertThat(response.getStatus()).as(email).isEqualTo(200);
    assertThat((String) JsonPath.read(response.getContentAsString(), "$.account.role"))
        .isEqualTo(role);
  }

  private MockHttpServletResponse login(String email, String password) throws Exception {
    return mockMvc
        .perform(
            post("/api/v1/auth/login")
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"email\":\"%s\",\"password\":\"%s\"}".formatted(email, password)))
        .andReturn()
        .getResponse();
  }
}
