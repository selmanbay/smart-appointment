import { describe, expect, it } from 'vitest';
import { formatCount, formatDuration, formatWorkingPeriods } from './format';

describe('format', () => {
  it('writes a stretch of time in hours once it reaches one', () => {
    expect(formatDuration(45)).toBe('45 min');
    expect(formatDuration(90)).toBe('1 h 30 min');
    expect(formatDuration(180)).toBe('3 h');
  });

  it('leaves the break out of the working hours', () => {
    const day = { dayOfWeek: 1, startTime: '09:00', endTime: '16:00' };

    expect(formatWorkingPeriods(day)).toEqual(['09:00–16:00']);
    expect(formatWorkingPeriods({ ...day, breakStart: '12:00', breakEnd: '13:00' })).toEqual([
      '09:00–12:00',
      '13:00–16:00',
    ]);
    expect(formatWorkingPeriods({ ...day, breakStart: '15:00', breakEnd: '16:00' })).toEqual([
      '09:00–15:00',
    ]);
  });

  it('uses the plural for everything but one', () => {
    expect(formatCount(0, 'service')).toBe('0 services');
    expect(formatCount(1, 'service')).toBe('1 service');
    expect(formatCount(2, 'service')).toBe('2 services');
  });
});
