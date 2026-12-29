package com.smartappointment.analytics;

import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.smartappointment.TestTokens;
import com.smartappointment.analytics.dto.DurationOption;
import com.smartappointment.analytics.dto.DurationSuggestion;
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
import java.util.List;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.context.properties.EnableConfigurationProperties;
import org.springframework.boot.webmvc.test.autoconfigure.WebMvcTest;
import org.springframework.context.annotation.Import;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;

/** Contract operation listDurationSuggestions through the security chain and error handling. */
@WebMvcTest(DurationSuggestionController.class)
@Import({SecurityConfig.class, CorsConfig.class, JwtConfig.class, AccessTokenCookies.class})
@EnableConfigurationProperties({CorsProperties.class, JwtProperties.class})
class DurationSuggestionControllerTest {

  private static final String PATH = "/api/v1/organizations/1/duration-suggestions";
  private static final AccountResponse HANNAH =
      new AccountResponse(
          2L, "Hannah Reid", "h@example.com", null, UserRole.ORGANIZATION_OWNER, 1L, null);

  @Autowired private MockMvc mockMvc;
  @MockitoBean private DurationSuggestionService durationSuggestionService;

  @Test
  void theSuggestionsAnswerInTheContractShape() throws Exception {
    when(durationSuggestionService.listSuggestions(1L, 2L))
        .thenReturn(
            List.of(
                new DurationSuggestion(
                    5L,
                    "Academic advising",
                    481,
                    90,
                    33.8,
                    180,
                    new DurationOption(30, List.of(0.0, 4.4)),
                    new DurationOption(35, List.of(0.0, 1.4)))));

    mockMvc
        .perform(get(PATH).header("Authorization", bearer()))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$[0].serviceId").value(5))
        .andExpect(jsonPath("$[0].serviceName").value("Academic advising"))
        .andExpect(jsonPath("$[0].measuredAppointments").value(481))
        .andExpect(jsonPath("$[0].medianDurationMinutes").value(33.8))
        .andExpect(jsonPath("$[0].measuredDays").value(90))
        .andExpect(jsonPath("$[0].runMinutes").value(180))
        .andExpect(jsonPath("$[0].current.durationMinutes").value(30))
        .andExpect(jsonPath("$[0].current.meanWaitMinutesByPosition[1]").value(4.4))
        .andExpect(jsonPath("$[0].suggested.durationMinutes").value(35));
  }

  @Test
  void aCallerWithoutATokenIsUnauthorized() throws Exception {
    mockMvc.perform(get(PATH)).andExpect(status().isUnauthorized());
    verifyNoInteractions(durationSuggestionService);
  }

  @Test
  void someoneOtherThanTheOwnerIsForbidden() throws Exception {
    when(durationSuggestionService.listSuggestions(1L, 2L))
        .thenThrow(new ForbiddenException("Only the owner."));

    mockMvc.perform(get(PATH).header("Authorization", bearer())).andExpect(status().isForbidden());
  }

  private static String bearer() {
    return "Bearer " + TestTokens.issuer(Clock.systemUTC()).issue(HANNAH).value();
  }
}
