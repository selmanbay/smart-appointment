import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import type { Appointment } from '../../api/types';
import { renderWithTheme } from '../../test/renderWithTheme';
import { AgendaList } from './AgendaList';

function createAppointment(overrides: Partial<Appointment>): Appointment {
  return {
    appointmentId: 1,
    serviceName: 'Academic advising',
    staffName: 'Maya Chen',
    customerName: 'Alex Morgan',
    start: '2026-11-23T09:00:00.000Z',
    end: '2026-11-23T09:30:00.000Z',
    status: 'BOOKED',
    estimatedWaitMinutes: 5,
    hasFeedback: false,
    ...overrides,
  };
}

const COMPLETED = createAppointment({ status: 'COMPLETED' });
const AFTER_BREAK = createAppointment({
  appointmentId: 2,
  customerName: 'Sofia Martin',
  start: '2026-11-23T11:00:00.000Z',
  end: '2026-11-23T11:30:00.000Z',
});
const AFTER_BUFFER = createAppointment({
  appointmentId: 3,
  customerName: 'Ethan Parker',
  start: '2026-11-23T11:35:00.000Z',
  end: '2026-11-23T12:05:00.000Z',
  estimatedWaitMinutes: 12,
});

describe('AgendaList (UC-7)', () => {
  it('shows the free time between two appointments, but not a short buffer', () => {
    renderWithTheme(
      <AgendaList
        appointments={[COMPLETED, AFTER_BREAK, AFTER_BUFFER]}
        selectedId={null}
        onSelect={vi.fn()}
      />,
    );

    expect(screen.getAllByText(/ free$/)).toHaveLength(1);
    expect(screen.getByText('1 h 30 min free')).toBeInTheDocument();
  });

  it('shows the estimate only for customers who are still waiting', () => {
    renderWithTheme(
      <AgendaList appointments={[COMPLETED, AFTER_BUFFER]} selectedId={null} onSelect={vi.fn()} />,
    );

    expect(screen.getByText('12 min')).toBeInTheDocument();
    expect(screen.queryByText('5 min')).not.toBeInTheDocument();
    expect(screen.getByText('Completed')).toBeInTheDocument();
  });

  it('opens the appointment that was pressed', async () => {
    const onSelect = vi.fn();
    renderWithTheme(
      <AgendaList appointments={[COMPLETED, AFTER_BREAK]} selectedId={null} onSelect={onSelect} />,
    );

    await userEvent.click(screen.getByText('Sofia Martin'));

    expect(onSelect).toHaveBeenCalledWith(2);
  });
});
