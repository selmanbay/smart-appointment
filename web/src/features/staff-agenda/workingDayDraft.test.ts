import { describe, expect, it } from 'vitest';
import {
  isDraftValid,
  toDrafts,
  toWorkingHours,
  toWorkingSpans,
  type WorkingDayDraft,
} from './workingDayDraft';

const MONDAY: WorkingDayDraft = {
  dayOfWeek: 1,
  isEnabled: true,
  startTime: '09:00',
  endTime: '16:00',
  breakStart: '12:00',
  breakEnd: '13:00',
};

describe('workingDayDraft', () => {
  it('lists all seven days and leaves out the days off again when saving', () => {
    const drafts = toDrafts([
      { dayOfWeek: 1, startTime: '09:00', endTime: '16:00', breakStart: null, breakEnd: null },
    ]);

    expect(drafts).toHaveLength(7);
    expect(toWorkingHours(drafts)).toEqual([
      { dayOfWeek: 1, startTime: '09:00', endTime: '16:00', breakStart: null, breakEnd: null },
    ]);
  });

  it('splits the working day around the break', () => {
    expect(toWorkingSpans(MONDAY)).toEqual([
      { start: '09:00', end: '12:00' },
      { start: '13:00', end: '16:00' },
    ]);
  });

  it('refuses times that are out of order, half a break or no clock time', () => {
    expect(isDraftValid(MONDAY)).toBe(true);
    expect(isDraftValid({ ...MONDAY, endTime: '12:30' })).toBe(false);
    expect(isDraftValid({ ...MONDAY, breakEnd: '' })).toBe(false);
    expect(isDraftValid({ ...MONDAY, startTime: '9' })).toBe(false);
    expect(isDraftValid({ ...MONDAY, isEnabled: false, startTime: '9' })).toBe(true);
  });
});
