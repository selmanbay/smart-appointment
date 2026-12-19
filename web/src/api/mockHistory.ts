import dayjs from 'dayjs';
import { APPOINTMENTS, FEEDBACK, STAFF } from './mockStore';
import type { VisitRecord } from './workloadFigures';

// Two weeks of past appointments for the analytics prototype, built like the backend demo data
// (R__demo_data.sql): five morning slots a weekday per staff member, every 11th a no-show and
// every 13th cancelled, so the screen shows realistic figures until it calls the API.

const HISTORY_DAYS = 14;
const MORNING_SLOTS = 5;
const SLOT_MINUTES = 30;
const DAY_START_HOUR = 9;
const WEEKEND_DAYS = [0, 6];
const NO_SHOW_EVERY = 11;
const CANCELLED_EVERY = 13;
const UNRATED_EVERY = 3;
const RATED_FIVE_EVERY = 4;
const MAX_WAIT_MINUTES = 9;
const ESTIMATE_SPREAD = 5;
/** 09:00–17:00 with a one-hour break, as in the demo working hours. */
export const WORKING_MINUTES_PER_DAY = 420;

export interface DatedVisit extends VisitRecord {
  start: string;
}

function statusOf(slotNumber: number): VisitRecord['status'] {
  if (slotNumber % NO_SHOW_EVERY === 0) {
    return 'NO_SHOW';
  }
  return slotNumber % CANCELLED_EVERY === 0 ? 'CANCELLED' : 'COMPLETED';
}

function ratingOf(slotNumber: number): number {
  return slotNumber % RATED_FIVE_EVERY === 0 ? 4 : 5;
}

function waitOf(slotNumber: number): number {
  return (slotNumber * 7) % MAX_WAIT_MINUTES;
}

/** The Eq. 4 estimate lands within a few minutes of the measured wait, as with the demo data. */
function estimateOf(slotNumber: number): number {
  return Math.max(0, waitOf(slotNumber) + ((slotNumber * 3) % ESTIMATE_SPREAD) - 2);
}

function pastVisit(slotNumber: number, staffId: number, start: dayjs.Dayjs): DatedVisit {
  const status = statusOf(slotNumber);
  const isCompleted = status === 'COMPLETED';
  const isRated = isCompleted && slotNumber % UNRATED_EVERY !== 0;
  return {
    staffId,
    status,
    start: start.toISOString(),
    durationMinutes: SLOT_MINUTES,
    waitMinutes: isCompleted ? waitOf(slotNumber) : null,
    estimatedWaitMinutes: status === 'CANCELLED' ? null : estimateOf(slotNumber),
    rating: isRated ? ratingOf(slotNumber) : null,
  };
}

function pastWorkingDays(): dayjs.Dayjs[] {
  return Array.from({ length: HISTORY_DAYS }, (_, index) =>
    dayjs()
      .startOf('day')
      .subtract(index + 1, 'day'),
  ).filter((day) => !WEEKEND_DAYS.includes(day.day()));
}

const HISTORY: DatedVisit[] = pastWorkingDays().flatMap((day, dayIndex) =>
  Array.from({ length: MORNING_SLOTS }, (_, slot) => slot).flatMap((slot) =>
    STAFF.map((staff, staffIndex) =>
      pastVisit(
        (dayIndex * MORNING_SLOTS + slot) * STAFF.length + staffIndex + 1,
        staff.staffId,
        day.hour(DAY_START_HOUR).add(slot * SLOT_MINUTES, 'minute'),
      ),
    ),
  ),
);

/** The history plus the prototype's own appointments, with ratings given in this session. */
export function allVisits(): DatedVisit[] {
  const current = APPOINTMENTS.map((appointment): DatedVisit => {
    const staff = STAFF.find((candidate) => candidate.fullName === appointment.staffName);
    const rating = FEEDBACK.find((given) => given.appointmentId === appointment.appointmentId);
    return {
      staffId: staff?.staffId ?? 0,
      status: appointment.status,
      start: appointment.start,
      durationMinutes: dayjs(appointment.end).diff(appointment.start, 'minute'),
      waitMinutes: null,
      estimatedWaitMinutes: null,
      rating: rating?.rating ?? null,
    };
  });
  return [...HISTORY, ...current];
}
