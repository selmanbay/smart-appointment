import { buildQuery, DEFAULT_ORGANIZATION_ID, requestJson } from './httpClient';
import type { Analytics, DurationSuggestion } from './types';

/** UC-15: workload, waiting time, cancellation and no-show figures for a period (owner). */
export async function getAnalytics(
  from: string,
  to: string,
  organizationId: number = DEFAULT_ORGANIZATION_ID,
): Promise<Analytics> {
  const query = buildQuery({ from, to });
  return requestJson<Analytics>(`/organizations/${String(organizationId)}/analytics${query}`);
}

/** UC-12: services whose booked duration does not fit the measured one (owner, ADR-0022). */
export async function listDurationSuggestions(
  organizationId: number,
): Promise<DurationSuggestion[]> {
  return requestJson<DurationSuggestion[]>(
    `/organizations/${String(organizationId)}/duration-suggestions`,
  );
}
