import dayjs from 'dayjs';
import type { WorkingHours } from '../api/types';

// One place for date and time formats (docs/design/UI_GUIDELINES.md section 4).

export function formatTime(isoDateTime: string): string {
  return dayjs(isoDateTime).format('HH:mm');
}

export function formatDay(isoDateTime: string): string {
  return dayjs(isoDateTime).format('ddd D MMM');
}

export function formatWeekday(isoDateTime: string): string {
  return dayjs(isoDateTime).format('ddd');
}

export function formatTimeRange(start: string, end: string): string {
  return `${formatTime(start)}–${formatTime(end)}`;
}

/** The hours of a working day, split at the break: "09:00–12:00" and "13:00–16:00". */
export function formatWorkingPeriods(hours: WorkingHours): string[] {
  const { startTime, endTime, breakStart, breakEnd } = hours;
  const periods =
    typeof breakStart === 'string' && typeof breakEnd === 'string'
      ? [
          { start: startTime, end: breakStart },
          { start: breakEnd, end: endTime },
        ]
      : [{ start: startTime, end: endTime }];
  return periods
    .filter(({ start, end }) => start !== end)
    .map(({ start, end }) => `${start}–${end}`);
}

export function formatMinutes(minutes: number): string {
  return `${String(minutes)} min`;
}

/** A longer stretch of time: 45 → "45 min", 180 → "3 h", 90 → "1 h 30 min". */
export function formatDuration(minutes: number): string {
  const hours = Math.floor(minutes / 60);
  const restMinutes = minutes % 60;
  if (hours === 0) {
    return formatMinutes(minutes);
  }
  return restMinutes === 0
    ? `${String(hours)} h`
    : `${String(hours)} h ${formatMinutes(restMinutes)}`;
}

/** A count with its noun: 1 → "1 service", 3 → "3 services". */
export function formatCount(count: number, noun: string): string {
  return `${String(count)} ${noun}${count === 1 ? '' : 's'}`;
}

/** A share between 0 and 1 as a whole percentage: 0.234 → "23%". */
export function formatPercent(share: number): string {
  return `${String(Math.round(share * 100))}%`;
}

/** A mean rating out of 5 with one decimal: "4.7 / 5". */
export function formatRating(rating: number): string {
  return `${rating.toFixed(1)} / 5`;
}

/** People per hour with one decimal: 1.795 → "1.8". */
export function formatRate(perHour: number): string {
  return perHour.toFixed(1);
}

/** A measured mean duration in whole minutes: "4 min". */
export function formatMeanMinutes(minutes: number): string {
  return formatMinutes(Math.round(minutes));
}
