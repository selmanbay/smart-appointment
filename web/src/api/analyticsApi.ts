import { buildQuery, DEFAULT_ORGANIZATION_ID, requestJson } from './httpClient';
import type { Analytics } from './types';

/** UC-15: workload, waiting time, cancellation and no-show figures for a period (owner). */
export async function getAnalytics(
  from: string,
  to: string,
  organizationId: number = DEFAULT_ORGANIZATION_ID,
): Promise<Analytics> {
  const query = buildQuery({ from, to });
  return requestJson<Analytics>(`/organizations/${String(organizationId)}/analytics${query}`);
}
