import dayjs from 'dayjs';

const DAY_FORMAT = 'YYYY-MM-DD';
const SUNDAY = 0;

export const DAYS_IN_WEEK = 7;

export function toDay(date: dayjs.ConfigType): string {
  return dayjs(date).format(DAY_FORMAT);
}

export function shiftDay(day: string, count: number): string {
  return dayjs(day).add(count, 'day').format(DAY_FORMAT);
}

/** Monday is 1 and Sunday 7, as in the working hours of the API. */
export function toDayOfWeek(day: string): number {
  const weekday = dayjs(day).day();
  return weekday === SUNDAY ? DAYS_IN_WEEK : weekday;
}
