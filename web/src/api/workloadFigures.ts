import type { AnalyticsFigures, AppointmentStatus } from './types';

// The F10 figures of SRS 2.6 and Eq. 2, as the backend calculates them. Used by the prototype API
// until the analytics endpoint is called directly.

export interface VisitRecord {
  staffId: number;
  status: AppointmentStatus;
  durationMinutes: number;
  /** SRS 2.6 W_i, or null when the service start was not recorded. */
  waitMinutes: number | null;
  /** SRS Eq. 4 estimate made at the start of the day, or null when the visit was cancelled. */
  estimatedWaitMinutes: number | null;
  rating: number | null;
}

const MINUTES_PER_HOUR = 60;

function share(part: number, whole: number): number {
  return whole === 0 ? 0 : part / whole;
}

function mean(values: number[]): number | null {
  return values.length === 0 ? null : values.reduce((sum, value) => sum + value, 0) / values.length;
}

/** Visits with both an estimate and a measured wait, as [estimated, measured] pairs. */
function waitPairs(visits: VisitRecord[]): [number, number][] {
  return visits.flatMap((visit) =>
    visit.estimatedWaitMinutes === null || visit.waitMinutes === null
      ? []
      : [[visit.estimatedWaitMinutes, visit.waitMinutes] as [number, number]],
  );
}

function count(visits: VisitRecord[], status: AppointmentStatus): number {
  return visits.filter((visit) => visit.status === status).length;
}

/** 60 / mean duration of the completed visits; null before the first one. */
function calculateServicesPerHour(visits: VisitRecord[]): number | null {
  const completed = visits.filter((visit) => visit.status === 'COMPLETED');
  const meanMinutes = mean(completed.map((visit) => visit.durationMinutes));
  return meanMinutes === null ? null : MINUTES_PER_HOUR / meanMinutes;
}

/** Rates: cancelled / booked and no-shows / (booked - cancelled); occupancy is capped at 1. */
export function calculateFigures(
  visits: VisitRecord[],
  availableMinutes: number,
): AnalyticsFigures {
  const cancelled = count(visits, 'CANCELLED');
  const noShows = count(visits, 'NO_SHOW');
  const pairs = waitPairs(visits);
  const bookedMinutes = visits
    .filter((visit) => visit.status !== 'CANCELLED')
    .reduce((sum, visit) => sum + visit.durationMinutes, 0);
  return {
    booked: visits.length,
    completed: count(visits, 'COMPLETED'),
    cancelled,
    noShows,
    cancellationRate: share(cancelled, visits.length),
    noShowRate: share(noShows, visits.length - cancelled),
    meanWaitMinutes: mean(visits.flatMap((visit) => visit.waitMinutes ?? [])),
    occupancy: availableMinutes === 0 ? null : Math.min(1, bookedMinutes / availableMinutes),
    meanRating: mean(visits.flatMap((visit) => visit.rating ?? [])),
    meanEstimatedWaitMinutes: mean(pairs.map(([estimated]) => estimated)),
    meanEstimationErrorMinutes: mean(
      pairs.map(([estimated, measured]) => Math.abs(estimated - measured)),
    ),
    arrivalsPerHour:
      availableMinutes === 0
        ? null
        : (visits.length - cancelled - noShows) / (availableMinutes / MINUTES_PER_HOUR),
    servicesPerHour: calculateServicesPerHour(visits),
  };
}
