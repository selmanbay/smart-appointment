import { formatMinutes } from '../format';

/** "No wait", "6 min" or, while a service is still learning, "No estimate": one wording everywhere. */
export function formatWait(waitMinutes: number | null): string {
  if (waitMinutes === null) {
    return 'No estimate';
  }
  return waitMinutes === 0 ? 'No wait' : formatMinutes(waitMinutes);
}
