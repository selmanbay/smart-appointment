package com.smartappointment.analytics;

import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.smartappointment.TestTokens;
import com.smartappointment.analytics.dto.AnalyticsFigures;
import com.smartappointment.analytics.dto.AnalyticsResponse;
import com.smartappointment.analytics.dto.StaffAnalytics;
import com.smartappointment.auth.AccessTokenCookies;
import com.smartappointment.auth.UserRole;
import com.smartappointment.auth.dto.AccountResponse;
import com.smartappointment.common.config.CorsProperties;
import com.smartappointment.common.config.JwtProperties;
import com.smartappointment.common.security.CorsConfig;
import com.smartappointment.common.security.JwtConfig;
import com.smartappointment.common.security.SecurityConfig;
import com.smartappointment.common.web.ForbiddenException;
import java.time.Clock;
import java.time.LocalDate;
import java.util.List;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.context.properties.EnableConfigurationProperties;
import org.springframework.boot.webmvc.test.autoconfigure.WebMvcTest;
import org.springframework.context.annotation.Import;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;

/** Contract operation getAnalytics through the security chain and error handling. */
@WebMvcTest(AnalyticsController.class)
@Import({SecurityConfig.class, CorsConfig.class, JwtConfig.class, AccessTokenCookies.class})
@EnableConfigurationProperties({CorsProperties.class, JwtProperties.class})
class AnalyticsControllerTest {

  private static final AccountResponse HANNAH =
      new AccountResponse(
          2L, "Hannah Reid", "h@example.com", null, UserRole.ORGANIZATION_OWNER, 1L, null);
  private static final LocalDate FROM = LocalDate.of(2026, 12, 1);
  private static final LocalDate TO = LocalDate.of(2026, 12, 7);

  @Autowired private MockMvc mockMvc;
  @MockitoBean private AnalyticsService analyticsService;

  @Test
  void theFiguresAnswerInTheContractShape() throws Exception {
    AnalyticsFigures figures =
        new AnalyticsFigures(10, 7, 1, 2, 0.1, 2.0 / 9, 4.5, 0.8, 1.6, 2.4, null, 3.0, 2.5);
    when(analyticsService.getAnalytics(1L, FROM, TO, 2L))
        .thenReturn(
            new AnalyticsResponse(
                FROM, TO, figures, List.of(StaffAnalytics.from(3L, "Maya Chen", figures))));

    mockMvc
        .perform(firstWeek())
        .andExpect(status().isOk())
        .andExpect(jsonPath("$.from").value("2026-12-01"))
        .andExpect(jsonPath("$.to").value("2026-12-07"))
        .andExpect(jsonPath("$.total.booked").value(10))
        .andExpect(jsonPath("$.total.noShows").value(2))
        .andExpect(jsonPath("$.total.cancellationRate").value(0.1))
        .andExpect(jsonPath("$.total.meanWaitMinutes").value(4.5))
        .andExpect(jsonPath("$.total.arrivalsPerHour").value(1.6))
        .andExpect(jsonPath("$.byStaff[0].servicesPerHour").value(2.4))
        .andExpect(jsonPath("$.total.meanRating").isEmpty())
        .andExpect(jsonPath("$.total.meanEstimationErrorMinutes").value(2.5))
        .andExpect(jsonPath("$.byStaff[0].meanEstimatedWaitMinutes").value(3.0))
        .andExpect(jsonPath("$.byStaff[0].staffId").value(3))
        .andExpect(jsonPath("$.byStaff[0].fullName").value("Maya Chen"))
        .andExpect(jsonPath("$.byStaff[0].completed").value(7))
        .andExpect(jsonPath("$.byStaff[0].occupancy").value(0.8));
  }

  @Test
  void bothDatesAreRequiredAndMustBeDates() throws Exception {
    mockMvc
        .perform(signedIn(get("/api/v1/organizations/1/analytics")).param("from", "2026-12-01"))
        .andExpect(status().isBadRequest());
    mockMvc
        .perform(
            signedIn(get("/api/v1/organizations/1/analytics"))
                .param("from", "yesterday")
                .param("to", "2026-12-07"))
        .andExpect(status().isBadRequest());
    verifyNoInteractions(analyticsService);
  }

  @Test
  void someoneOtherThanTheOwnerIsForbidden() throws Exception {
    when(analyticsService.getAnalytics(1L, FROM, TO, 2L))
        .thenThrow(new ForbiddenException("Only the owner."));

    mockMvc.perform(firstWeek()).andExpect(status().isForbidden());
  }

  /** The first week of December. */
  private static MockHttpServletRequestBuilder firstWeek() {
    return signedIn(get("/api/v1/organizations/1/analytics"))
        .param("from", FROM.toString())
        .param("to", TO.toString());
  }

  private static MockHttpServletRequestBuilder signedIn(MockHttpServletRequestBuilder request) {
    String token = TestTokens.issuer(Clock.systemUTC()).issue(HANNAH).value();
    return request.header("Authorization", "Bearer " + token);
  }
}
