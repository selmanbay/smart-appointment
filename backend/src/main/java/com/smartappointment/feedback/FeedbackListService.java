package com.smartappointment.feedback;

import com.smartappointment.auth.AccountService;
import com.smartappointment.common.web.ForbiddenException;
import com.smartappointment.feedback.dto.FeedbackPageResponse;
import com.smartappointment.feedback.dto.FeedbackQuery;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/** Contract operation listFeedback (UC-15): only the organization's owner reads its ratings. */
@Service
public class FeedbackListService {

  private final AccountService accountService;
  private final FeedbackViews feedbackViews;

  FeedbackListService(AccountService accountService, FeedbackViews feedbackViews) {
    this.accountService = accountService;
    this.feedbackViews = feedbackViews;
  }

  /** 403 unless the caller owns the organization. */
  @Transactional(readOnly = true)
  public FeedbackPageResponse listFeedback(
      Long organizationId, Long callerUserId, FeedbackQuery query) {
    if (!accountService.currentAccount(callerUserId).isOwnerOf(organizationId)) {
      throw new ForbiddenException("Only the organization's owner can read its feedback.");
    }
    return feedbackViews.page(organizationId, query);
  }
}
