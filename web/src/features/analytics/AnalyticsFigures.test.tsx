import { screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import type { AnalyticsFigures } from '../../api/types';
import { renderWithTheme } from '../../test/renderWithTheme';
import { FigureGrid } from './FigureGrid';
import { StaffWorkloadTable } from './StaffWorkloadTable';

const FIGURES: AnalyticsFigures = {
  booked: 40,
  completed: 33,
  cancelled: 3,
  noShows: 4,
  cancellationRate: 0.075,
  noShowRate: 4 / 37,
  meanWaitMinutes: 3.6,
  occupancy: 0.42,
  meanRating: 4.74,
  meanEstimatedWaitMinutes: 5.2,
  meanEstimationErrorMinutes: 1.6,
  arrivalsPerHour: 1.62,
  servicesPerHour: 1.795,
};

describe('FigureGrid (UC-15)', () => {
  it('shows each figure with the count behind it', () => {
    renderWithTheme(<FigureGrid total={FIGURES} />);

    expect(screen.getByText('40')).toBeInTheDocument();
    expect(screen.getByText('33 completed')).toBeInTheDocument();
    expect(screen.getByText('8%')).toBeInTheDocument();
    expect(screen.getByText('11%')).toBeInTheDocument();
    expect(screen.getByText('4 min')).toBeInTheDocument();
    expect(screen.getByText('42%')).toBeInTheDocument();
    expect(screen.getByText('4.7 / 5')).toBeInTheDocument();
    expect(screen.getByText('1.6')).toBeInTheDocument();
    expect(screen.getByText('1.8')).toBeInTheDocument();
  });

  it('compares the estimated wait with the measured wait (SRS Eq. 4)', () => {
    renderWithTheme(<FigureGrid total={FIGURES} />);

    expect(screen.getByText('5 min')).toBeInTheDocument();
    expect(screen.getByText('± 2 min')).toBeInTheDocument();
  });

  it('says when a figure could not be measured', () => {
    renderWithTheme(
      <FigureGrid
        total={{
          ...FIGURES,
          meanWaitMinutes: null,
          occupancy: null,
          meanRating: null,
          meanEstimatedWaitMinutes: null,
          meanEstimationErrorMinutes: null,
          arrivalsPerHour: null,
          servicesPerHour: null,
        }}
      />,
    );

    expect(screen.getAllByText('Not measured')).toHaveLength(6);
    expect(screen.getByText('No ratings yet')).toBeInTheDocument();
  });
});

describe('StaffWorkloadTable (F10)', () => {
  it('lists each staff member with their occupancy', () => {
    renderWithTheme(
      <StaffWorkloadTable
        staff={[
          { ...FIGURES, staffId: 1, fullName: 'Maya Chen' },
          { ...FIGURES, staffId: 2, fullName: 'Daniel Brooks', occupancy: null, meanRating: null },
        ]}
      />,
    );

    expect(screen.getByText('Maya Chen')).toBeInTheDocument();
    expect(screen.getByText('Daniel Brooks')).toBeInTheDocument();
    expect(screen.getAllByRole('progressbar', { name: 'Occupancy' })).toHaveLength(1);
  });
});
