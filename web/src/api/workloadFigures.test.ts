import { describe, expect, it } from 'vitest';
import type { AppointmentStatus } from './types';
import { calculateFigures, type VisitRecord } from './workloadFigures';

function visit(status: AppointmentStatus, waitMinutes: number | null = null): VisitRecord {
  return {
    staffId: 1,
    status,
    durationMinutes: 20,
    waitMinutes,
    estimatedWaitMinutes: null,
    rating: null,
  };
}

describe('calculateFigures (SRS 2.6, Eq. 2)', () => {
  it('divides cancellations by bookings and no-shows by bookings that were not cancelled', () => {
    const figures = calculateFigures(
      [
        visit('COMPLETED'),
        visit('COMPLETED'),
        visit('NO_SHOW'),
        visit('CANCELLED'),
        visit('BOOKED'),
      ],
      420,
    );

    expect(figures.booked).toBe(5);
    expect(figures.completed).toBe(2);
    expect(figures.cancellationRate).toBeCloseTo(0.2);
    expect(figures.noShowRate).toBeCloseTo(0.25);
  });

  it('gives zero rates and no measured figures for an empty period', () => {
    const figures = calculateFigures([], 0);

    expect(figures.cancellationRate).toBe(0);
    expect(figures.noShowRate).toBe(0);
    expect(figures.meanWaitMinutes).toBeNull();
    expect(figures.occupancy).toBeNull();
    expect(figures.meanRating).toBeNull();
  });

  it('follows the Eq. 2 example: 17 booked 20-minute appointments in 420 minutes', () => {
    const visits = [...Array.from({ length: 17 }, () => visit('COMPLETED')), visit('CANCELLED')];

    expect(calculateFigures(visits, 420).occupancy).toBeCloseTo(340 / 420);
    expect(calculateFigures(visits, 60).occupancy).toBe(1);
  });

  it('averages only the measured waits and the given ratings', () => {
    const figures = calculateFigures(
      [
        { ...visit('COMPLETED', 4), rating: 5 },
        { ...visit('COMPLETED', 8), rating: 4 },
        visit('NO_SHOW'),
      ],
      420,
    );

    expect(figures.meanWaitMinutes).toBe(6);
    expect(figures.meanRating).toBe(4.5);
  });

  it('compares the Eq. 4 estimate with the measured wait of the same visits', () => {
    const figures = calculateFigures(
      [
        { ...visit('COMPLETED', 10), estimatedWaitMinutes: 4 },
        { ...visit('COMPLETED', 2), estimatedWaitMinutes: 5 },
        { ...visit('NO_SHOW'), estimatedWaitMinutes: 9 },
      ],
      420,
    );

    expect(figures.meanEstimatedWaitMinutes).toBe(4.5);
    expect(figures.meanEstimationErrorMinutes).toBe(4.5);
  });
});
