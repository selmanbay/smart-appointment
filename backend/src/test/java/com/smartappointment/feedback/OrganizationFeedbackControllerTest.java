package com.smartappointment.feedback;

import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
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
import com.smartappointment.common.web.ForbiddenException;
import com.smartappointment.common.web.PageMetadata;
import com.smartappointment.feedback.dto.FeedbackPageResponse;
import com.smartappointment.feedback.dto.FeedbackQuery;
import com.smartappointment.feedback.dto.FeedbackResponse;
import java.time.Clock;
import java.time.OffsetDateTime;
import java.util.List;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.context.properties.EnableConfigurationProperties;
import org.springframework.boot.webmvc.test.autoconfigure.WebMvcTest;
import org.springframework.context.annotation.Import;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;

/** Contract operation listFeedback through the security chain and error handling. */
@WebMvcTest(OrganizationFeedbackController.class)
@Import({SecurityConfig.class, CorsConfig.class, JwtConfig.class, AccessTokenCookies.class})
@EnableConfigurationProperties({CorsProperties.class, JwtProperties.class})
class OrganizationFeedbackControllerTest {

  private static final AccountResponse HANNAH =
      new AccountResponse(
          2L, "Hannah Reid", "h@example.com", null, UserRole.ORGANIZATION_OWNER, 1L, null);

  @Autowired private MockMvc mockMvc;
  @MockitoBean private FeedbackListService feedbackListService;

  @Test
  void theOwnerListAnswersOnePage() throws Exception {
    FeedbackResponse rating =
        new FeedbackResponse(
            5L,
            42L,
            "Maya Chen",
            "Academic advising",
            4,
            null,
            OffsetDateTime.parse("2026-12-01T13:00+03:00"));
    when(feedbackListService.listFeedback(1L, 2L, new FeedbackQuery(3L, 1, 10)))
        .thenReturn(new FeedbackPageResponse(List.of(rating), new PageMetadata(1, 10, 11, 2)));

    mockMvc
        .perform(
            signedIn(get("/api/v1/organizations/1/feedback"))
                .param("staffId", "3")
                .param("page", "1")
                .param("size", "10"))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$.content[0].feedbackId").value(5))
        .andExpect(jsonPath("$.content[0].comment").isEmpty())
        .andExpect(jsonPath("$.page.totalElements").value(11))
        .andExpect(jsonPath("$.page.totalPages").value(2));
  }

  @Test
  void aPageOutsideTheContractLimitsIsABadRequest() throws Exception {
    for (String[] param :
        new String[][] {{"size", "101"}, {"size", "0"}, {"page", "-1"}, {"staffId", "x"}}) {
      mockMvc
          .perform(signedIn(get("/api/v1/organizations/1/feedback")).param(param[0], param[1]))
          .andExpect(status().isBadRequest());
    }
    verifyNoInteractions(feedbackListService);
  }

  @Test
  void someoneOtherThanTheOwnerIsForbidden() throws Exception {
    when(feedbackListService.listFeedback(1L, 2L, new FeedbackQuery(null, null, null)))
        .thenThrow(new ForbiddenException("Only the owner."));

    mockMvc
        .perform(signedIn(get("/api/v1/organizations/1/feedback")))
        .andExpect(status().isForbidden());
  }

  @Test
  void signingInIsRequired() throws Exception {
    mockMvc.perform(get("/api/v1/organizations/1/feedback")).andExpect(status().isUnauthorized());
    verifyNoInteractions(feedbackListService);
  }

  private static MockHttpServletRequestBuilder signedIn(MockHttpServletRequestBuilder request) {
    String token = TestTokens.issuer(Clock.systemUTC()).issue(HANNAH).value();
    return request.header("Authorization", "Bearer " + token);
  }
}
