import dayjs from 'dayjs';
import { allVisits, WORKING_MINUTES_PER_DAY } from './mockHistory';
import { STAFF } from './mockStore';
import type { Analytics } from './types';
import { calculateFigures } from './workloadFigures';

// Prototype API with the signature of getAnalytics in api/openapi.yaml (from and to are
// YYYY-MM-DD, both included), so the screen does not change when it calls /api/v1.

const WEEKEND_DAYS = [0, 6];

function workingDaysBetween(from: string, to: string): number {
  const days = dayjs(to).diff(from, 'day') + 1;
  return Array.from({ length: Math.max(days, 0) }, (_, index) =>
    dayjs(from).add(index, 'day'),
  ).filter((day) => !WEEKEND_DAYS.includes(day.day())).length;
}

/** UC-15: figures for the period, in total and per staff member. */
export async function getAnalytics(from: string, to: string): Promise<Analytics> {
  const start = dayjs(from).startOf('day');
  const end = dayjs(to).endOf('day');
  const visits = allVisits().filter(
    (visit) => !dayjs(visit.start).isBefore(start) && !dayjs(visit.start).isAfter(end),
  );
  const availableMinutes = workingDaysBetween(from, to) * WORKING_MINUTES_PER_DAY;
  return Promise.resolve({
    from,
    to,
    total: calculateFigures(visits, availableMinutes * STAFF.length),
    byStaff: STAFF.map((staff) => ({
      staffId: staff.staffId,
      fullName: staff.fullName,
      ...calculateFigures(
        visits.filter((visit) => visit.staffId === staff.staffId),
        availableMinutes,
      ),
    })),
  });
}
