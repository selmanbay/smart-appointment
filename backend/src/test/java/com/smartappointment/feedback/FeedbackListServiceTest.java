package com.smartappointment.feedback;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;

import com.smartappointment.auth.AccountService;
import com.smartappointment.auth.UserRole;
import com.smartappointment.auth.dto.AccountResponse;
import com.smartappointment.common.web.ForbiddenException;
import com.smartappointment.common.web.PageMetadata;
import com.smartappointment.feedback.dto.FeedbackPageResponse;
import com.smartappointment.feedback.dto.FeedbackQuery;
import java.util.List;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

/** UC-15: only the owner of the organization reads its ratings. */
@ExtendWith(MockitoExtension.class)
class FeedbackListServiceTest {

  private static final FeedbackQuery ALL = new FeedbackQuery(null, null, null);

  @Mock private AccountService accountService;
  @Mock private FeedbackViews feedbackViews;
  @InjectMocks private FeedbackListService service;

  @Test
  void theOwnerReadsTheOrganizationsRatings() {
    FeedbackPageResponse page = new FeedbackPageResponse(List.of(), new PageMetadata(0, 20, 0, 0));
    when(accountService.currentAccount(2L))
        .thenReturn(account(2L, UserRole.ORGANIZATION_OWNER, 1L));
    when(feedbackViews.page(1L, ALL)).thenReturn(page);

    assertThat(service.listFeedback(1L, 2L, ALL)).isSameAs(page);
  }

  @Test
  void staffAndOwnersOfOtherOrganizationsAreForbidden() {
    when(accountService.currentAccount(4L)).thenReturn(account(4L, UserRole.STAFF, 1L));
    when(accountService.currentAccount(3L))
        .thenReturn(account(3L, UserRole.ORGANIZATION_OWNER, 7L));

    assertThatThrownBy(() -> service.listFeedback(1L, 4L, ALL))
        .isInstanceOf(ForbiddenException.class);
    assertThatThrownBy(() -> service.listFeedback(1L, 3L, ALL))
        .isInstanceOf(ForbiddenException.class);
    verifyNoInteractions(feedbackViews);
  }

  @Test
  void theQueryFallsBackToTheContractDefaults() {
    assertThat(ALL.pageOrDefault()).isZero();
    assertThat(ALL.sizeOrDefault()).isEqualTo(20);
    assertThat(new FeedbackQuery(3L, 2, 50).sizeOrDefault()).isEqualTo(50);
  }

  private static AccountResponse account(long userId, UserRole role, Long organizationId) {
    return new AccountResponse(
        userId, "Someone", "s@example.com", null, role, organizationId, null);
  }
}
