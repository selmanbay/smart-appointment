import dayjs from 'dayjs';

// One place for date and time formats (docs/design/UI_GUIDELINES.md section 4).

export function formatTime(isoDateTime: string): string {
  return dayjs(isoDateTime).format('HH:mm');
}

export function formatDay(isoDateTime: string): string {
  return dayjs(isoDateTime).format('ddd D MMM');
}

export function formatTimeRange(start: string, end: string): string {
  return `${formatTime(start)}–${formatTime(end)}`;
}

export function formatMinutes(minutes: number): string {
  return `${String(minutes)} min`;
}

/** A share between 0 and 1 as a whole percentage: 0.234 → "23%". */
export function formatPercent(share: number): string {
  return `${String(Math.round(share * 100))}%`;
}

/** A mean rating out of 5 with one decimal: "4.7 / 5". */
export function formatRating(rating: number): string {
  return `${rating.toFixed(1)} / 5`;
}

/** A measured mean duration in whole minutes: "4 min". */
export function formatMeanMinutes(minutes: number): string {
  return formatMinutes(Math.round(minutes));
}
