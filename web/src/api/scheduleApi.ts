import { buildQuery, requestJson } from './httpClient';
import type {
  ScheduleChangeRequest,
  ScheduleChangeRequestInput,
  ScheduleChangeStatus,
  WorkingHours,
} from './types';

/** UC-9 / UC-12: weekly working hours of a staff member. */
export async function getWorkingHours(staffId: number): Promise<WorkingHours[]> {
  return requestJson<WorkingHours[]>(`/staff/${String(staffId)}/working-hours`);
}

/** UC-9 / UC-12: replace weekly working hours; throws 409 ApiError on booking conflicts. */
export async function setWorkingHours(
  staffId: number,
  hours: WorkingHours[],
): Promise<WorkingHours[]> {
  return requestJson<WorkingHours[]>(`/staff/${String(staffId)}/working-hours`, {
    method: 'PUT',
    body: hours,
  });
}

/** UC-9: submit a schedule change request when new hours conflict with bookings (staff). */
export async function createScheduleChangeRequest(
  staffId: number,
  request: ScheduleChangeRequestInput,
): Promise<ScheduleChangeRequest> {
  return requestJson<ScheduleChangeRequest>(`/staff/${String(staffId)}/schedule-change-requests`, {
    method: 'POST',
    body: request,
  });
}

/** UC-10: schedule change requests of an organization (owner). */
export async function listScheduleChangeRequests(
  organizationId: number,
  status?: ScheduleChangeStatus,
): Promise<ScheduleChangeRequest[]> {
  const query = buildQuery({ status });
  return requestJson<ScheduleChangeRequest[]>(
    `/organizations/${String(organizationId)}/schedule-change-requests${query}`,
  );
}

/** UC-10: approve or reject a pending schedule change request (owner). */
export async function decideScheduleChangeRequest(
  requestId: number,
  decision: 'APPROVED' | 'REJECTED',
): Promise<ScheduleChangeRequest> {
  return requestJson<ScheduleChangeRequest>(
    `/schedule-change-requests/${String(requestId)}/decision`,
    { method: 'POST', body: { decision } },
  );
}
