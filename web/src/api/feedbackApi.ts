import { APPOINTMENTS, FEEDBACK } from './mockStore';
import type { Feedback, FeedbackRequest } from './types';

// Prototype API backed by mockStore, with the signatures of submitFeedback and listFeedback in
// api/openapi.yaml, so screens do not change when it is switched to fetch() against /api/v1.

/** UC-7: rejects like the backend's 409 answers when the appointment cannot be rated. */
export async function submitFeedback(
  appointmentId: number,
  request: FeedbackRequest,
): Promise<Feedback> {
  const appointment = APPOINTMENTS.find((candidate) => candidate.appointmentId === appointmentId);
  if (appointment === undefined) {
    return Promise.reject(new Error('This appointment was not found.'));
  }
  if (appointment.status !== 'COMPLETED') {
    return Promise.reject(new Error('You can rate an appointment only after it is completed.'));
  }
  if (appointment.hasFeedback) {
    return Promise.reject(new Error('You have already rated this appointment.'));
  }
  const comment = request.comment?.trim();
  const feedback: Feedback = {
    feedbackId: FEEDBACK.length + 1,
    appointmentId,
    staffName: appointment.staffName,
    serviceName: appointment.serviceName,
    rating: request.rating,
    comment: comment === undefined || comment === '' ? null : comment,
    createdAt: new Date().toISOString(),
  };
  FEEDBACK.push(feedback);
  appointment.hasFeedback = true;
  return Promise.resolve(feedback);
}

/** UC-15: the organization's ratings, newest first. */
export async function listFeedback(): Promise<Feedback[]> {
  return Promise.resolve(
    [...FEEDBACK].sort((first, second) => second.createdAt.localeCompare(first.createdAt)),
  );
}
