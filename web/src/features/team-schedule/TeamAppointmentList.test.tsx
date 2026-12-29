import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import type { Appointment } from '../../api/types';
import { renderWithTheme } from '../../test/renderWithTheme';
import { TeamAppointmentList } from './TeamAppointmentList';

const WEDNESDAY: Appointment = {
  appointmentId: 1,
  customerName: 'Rudo Dube',
  staffId: 1,
  staffName: 'Maya Chen',
  serviceId: 1,
  serviceName: 'Academic advising',
  start: '2026-12-23T09:00:00',
  end: '2026-12-23T09:30:00',
  status: 'BOOKED',
  estimatedWaitMinutes: 0,
  hasFeedback: false,
};
const THURSDAY: Appointment = {
  ...WEDNESDAY,
  appointmentId: 2,
  customerName: 'Omar Fares',
  start: '2026-12-24T09:00:00',
  end: '2026-12-24T09:30:00',
};

describe('TeamAppointmentList', () => {
  it('opens the first day and keeps the later ones folded', () => {
    renderWithTheme(
      <TeamAppointmentList appointments={[WEDNESDAY, THURSDAY]} onSelect={vi.fn()} />,
    );

    expect(screen.getByRole('button', { name: /Wednesday 23 December/ })).toHaveAttribute(
      'aria-expanded',
      'true',
    );
    expect(screen.getByRole('button', { name: /Thursday 24 December/ })).toHaveAttribute(
      'aria-expanded',
      'false',
    );
  });

  it('opens another day and passes on the appointment that was pressed', async () => {
    const onSelect = vi.fn();
    renderWithTheme(
      <TeamAppointmentList appointments={[WEDNESDAY, THURSDAY]} onSelect={onSelect} />,
    );

    await userEvent.click(screen.getByRole('button', { name: /Thursday 24 December/ }));
    await userEvent.click(await screen.findByRole('button', { name: /Omar Fares/ }));

    expect(onSelect).toHaveBeenCalledWith(THURSDAY);
  });
});
