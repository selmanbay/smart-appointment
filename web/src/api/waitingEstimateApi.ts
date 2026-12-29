import { requestJson } from './httpClient';
import type { WaitingEstimate, WaitingEstimateSettings } from './types';

function waitingEstimatePath(organizationId: number): string {
  return `/organizations/${String(organizationId)}/waiting-estimate`;
}

/** F9: the estimate settings and what each service has learned so far (owner). */
export async function getWaitingEstimate(organizationId: number): Promise<WaitingEstimate> {
  return requestJson<WaitingEstimate>(waitingEstimatePath(organizationId));
}

/** F9: save the estimate settings (owner). */
export async function setWaitingEstimate(
  organizationId: number,
  settings: WaitingEstimateSettings,
): Promise<WaitingEstimate> {
  return requestJson<WaitingEstimate>(waitingEstimatePath(organizationId), {
    method: 'PUT',
    body: settings,
  });
}
