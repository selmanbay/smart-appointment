import type { WorkingHours } from '../../api/types';
import type { HourSpan } from '../../components/timeline/HourTrack';

export const WEEKDAYS = [
  { value: 1, label: 'Monday' },
  { value: 2, label: 'Tuesday' },
  { value: 3, label: 'Wednesday' },
  { value: 4, label: 'Thursday' },
  { value: 5, label: 'Friday' },
  { value: 6, label: 'Saturday' },
  { value: 7, label: 'Sunday' },
];

const CLOCK_TIME = /^([01]\d|2[0-3]):[0-5]\d$/;

/** One weekday as it is being edited; nothing counts until it is saved. */
export interface WorkingDayDraft {
  dayOfWeek: number;
  isEnabled: boolean;
  startTime: string;
  endTime: string;
  breakStart: string;
  breakEnd: string;
}

export function toDrafts(hours: WorkingHours[]): WorkingDayDraft[] {
  return WEEKDAYS.map(({ value }) => {
    const existing = hours.find((entry) => entry.dayOfWeek === value);
    return {
      dayOfWeek: value,
      isEnabled: existing !== undefined,
      startTime: existing?.startTime ?? '09:00',
      endTime: existing?.endTime ?? '17:00',
      breakStart: existing?.breakStart ?? '',
      breakEnd: existing?.breakEnd ?? '',
    };
  });
}

export function toWorkingHours(drafts: WorkingDayDraft[]): WorkingHours[] {
  return drafts
    .filter((draft) => draft.isEnabled)
    .map((draft) => ({
      dayOfWeek: draft.dayOfWeek,
      startTime: draft.startTime,
      endTime: draft.endTime,
      breakStart: draft.breakStart.trim() === '' ? null : draft.breakStart.trim(),
      breakEnd: draft.breakEnd.trim() === '' ? null : draft.breakEnd.trim(),
    }));
}

function hasBreak(draft: WorkingDayDraft): boolean {
  return draft.breakStart.trim() !== '' || draft.breakEnd.trim() !== '';
}

/** The hours at work: one span, or two around the break. */
export function toWorkingSpans(draft: WorkingDayDraft): HourSpan[] {
  if (!draft.isEnabled || !isDraftValid(draft)) {
    return [];
  }
  return hasBreak(draft)
    ? [
        { start: draft.startTime, end: draft.breakStart.trim() },
        { start: draft.breakEnd.trim(), end: draft.endTime },
      ]
    : [{ start: draft.startTime, end: draft.endTime }];
}

/** Clock times in order; two-digit times compare correctly as text. */
export function isDraftValid(draft: WorkingDayDraft): boolean {
  if (!draft.isEnabled) {
    return true;
  }
  const times = hasBreak(draft)
    ? [draft.startTime, draft.breakStart.trim(), draft.breakEnd.trim(), draft.endTime]
    : [draft.startTime, draft.endTime];
  return times.every(
    (time, index) => CLOCK_TIME.test(time) && (index === 0 || (times[index - 1] ?? '') < time),
  );
}
