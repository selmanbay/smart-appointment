import type { ScheduleChangeRequest, ScheduleChangeStatus } from '../../api/types';

const DAY_NAMES: Record<number, string> = {
  1: 'Monday',
  2: 'Tuesday',
  3: 'Wednesday',
  4: 'Thursday',
  5: 'Friday',
  6: 'Saturday',
  7: 'Sunday',
};

export const REQUEST_STATUS_STYLE: Record<ScheduleChangeStatus, { label: string; color: string }> =
  {
    PENDING: { label: 'Pending', color: 'yellow' },
    APPROVED: { label: 'Approved', color: 'accent' },
    REJECTED: { label: 'Rejected', color: 'red' },
  };

/** The requested shift: "Monday, 09:00–13:00". */
export function formatRequestedShift(request: ScheduleChangeRequest): string {
  const day = DAY_NAMES[request.dayOfWeek] ?? `Day ${String(request.dayOfWeek)}`;
  return `${day}, ${request.newStartTime}–${request.newEndTime}`;
}
