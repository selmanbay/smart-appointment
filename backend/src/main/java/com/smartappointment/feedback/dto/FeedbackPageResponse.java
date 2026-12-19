package com.smartappointment.feedback.dto;

import com.smartappointment.common.web.PageMetadata;
import java.util.List;

/** One page of feedback, newest first (contract: FeedbackPage). */
public record FeedbackPageResponse(List<FeedbackResponse> content, PageMetadata page) {}
