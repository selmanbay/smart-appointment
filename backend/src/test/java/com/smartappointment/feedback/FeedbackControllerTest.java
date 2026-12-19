package com.smartappointment.feedback;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.smartappointment.TestTokens;
import com.smartappointment.auth.AccessTokenCookies;
import com.smartappointment.auth.UserRole;
import com.smartappointment.auth.dto.AccountResponse;
import com.smartappointment.common.config.CorsProperties;
import com.smartappointment.common.config.JwtProperties;
import com.smartappointment.common.security.CorsConfig;
import com.smartappointment.common.security.JwtConfig;
import com.smartappointment.common.security.SecurityConfig;
import com.smartappointment.feedback.dto.FeedbackRequest;
import com.smartappointment.feedback.dto.FeedbackResponse;
import java.time.Clock;
import java.time.OffsetDateTime;
import java.util.List;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.context.properties.EnableConfigurationProperties;
import org.springframework.boot.webmvc.test.autoconfigure.WebMvcTest;
import org.springframework.context.annotation.Import;
import org.springframework.http.MediaType;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;

/** Contract operation submitFeedback through the security chain and error handling. */
@WebMvcTest(FeedbackController.class)
@Import({SecurityConfig.class, CorsConfig.class, JwtConfig.class, AccessTokenCookies.class})
@EnableConfigurationProperties({CorsProperties.class, JwtProperties.class})
class FeedbackControllerTest {

  private static final AccountResponse ALEX =
      new AccountResponse(9L, "Alex Morgan", "a@example.com", null, UserRole.CUSTOMER, null, null);
  private static final FeedbackResponse SAVED =
      new FeedbackResponse(
          5L,
          42L,
          "Maya Chen",
          "Academic advising",
          4,
          "Helpful",
          OffsetDateTime.parse("2026-12-01T13:00+03:00"));

  @Autowired private MockMvc mockMvc;
  @MockitoBean private FeedbackSubmissionService feedbackSubmissionService;

  @Test
  void aSavedRatingAnswers201WithTheContractFields() throws Exception {
    when(feedbackSubmissionService.submitFeedback(42L, 9L, new FeedbackRequest(4, "Helpful")))
        .thenReturn(SAVED);

    mockMvc
        .perform(
            signedIn(post("/api/v1/appointments/42/feedback"))
                .content("{\"rating\":4,\"comment\":\"Helpful\"}"))
        .andExpect(status().isCreated())
        .andExpect(jsonPath("$.feedbackId").value(5))
        .andExpect(jsonPath("$.appointmentId").value(42))
        .andExpect(jsonPath("$.staffName").value("Maya Chen"))
        .andExpect(jsonPath("$.serviceName").value("Academic advising"))
        .andExpect(jsonPath("$.rating").value(4))
        .andExpect(jsonPath("$.comment").value("Helpful"))
        .andExpect(jsonPath("$.createdAt").value("2026-12-01T13:00:00+03:00"));
  }

  @Test
  void aRatingOutsideOneToFiveOrALongCommentIsABadRequest() throws Exception {
    for (String body :
        List.of(
            "{\"rating\":0}",
            "{\"rating\":6}",
            "{}",
            "{\"rating\":3,\"comment\":\"" + "x".repeat(1001) + "\"}")) {
      mockMvc
          .perform(signedIn(post("/api/v1/appointments/42/feedback")).content(body))
          .andExpect(status().isBadRequest());
    }
    verifyNoInteractions(feedbackSubmissionService);
  }

  @Test
  void aSecondRatingAnswers409WithItsCode() throws Exception {
    when(feedbackSubmissionService.submitFeedback(eq(42L), eq(9L), any()))
        .thenThrow(FeedbackProblem.ALREADY_GIVEN.exception());

    mockMvc
        .perform(signedIn(post("/api/v1/appointments/42/feedback")).content("{\"rating\":5}"))
        .andExpect(status().isConflict())
        .andExpect(jsonPath("$.code").value("ALREADY_GIVEN"));
  }

  private static MockHttpServletRequestBuilder signedIn(MockHttpServletRequestBuilder request) {
    String token = TestTokens.issuer(Clock.systemUTC()).issue(ALEX).value();
    return request
        .header("Authorization", "Bearer " + token)
        .contentType(MediaType.APPLICATION_JSON);
  }
}
