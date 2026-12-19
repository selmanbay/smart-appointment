import { buildQuery, DEFAULT_ORGANIZATION_ID, requestJson } from './httpClient';
import type { Feedback, FeedbackRequest, PageInfo } from './types';

interface FeedbackPage {
  content: Feedback[];
  page: PageInfo;
}

/** UC-7: rate a completed appointment once (its customer). */
export async function submitFeedback(
  appointmentId: number,
  request: FeedbackRequest,
): Promise<Feedback> {
  const comment = request.comment?.trim();
  const payload: FeedbackRequest =
    comment === undefined || comment === ''
      ? { rating: request.rating }
      : { rating: request.rating, comment };
  return requestJson<Feedback>(`/appointments/${String(appointmentId)}/feedback`, {
    method: 'POST',
    body: payload,
  });
}

/** UC-15: customer ratings for an organization, newest first (owner). */
export async function listFeedback(
  organizationId: number = DEFAULT_ORGANIZATION_ID,
  staffId?: number,
): Promise<Feedback[]> {
  const query = buildQuery({ staffId, page: 0, size: 20 });
  const page = await requestJson<FeedbackPage>(
    `/organizations/${String(organizationId)}/feedback${query}`,
  );
  return page.content;
}
