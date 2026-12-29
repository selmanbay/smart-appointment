import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { getStaffAgenda, updateStatus } from '../../api/appointmentsApi';
import type { Account, Appointment } from '../../api/types';
import { SessionContext } from '../../components/session/SessionContext';
import { renderWithTheme } from '../../test/renderWithTheme';
import { StaffAgendaPage } from './StaffAgendaPage';

vi.mock('../../api/appointmentsApi');

const BOOKED: Appointment = {
  appointmentId: 103,
  serviceName: 'Academic advising',
  staffName: 'Maya Chen',
  customerName: 'Alex Morgan',
  start: '2026-11-23T10:00:00.000Z',
  end: '2026-11-23T10:30:00.000Z',
  status: 'BOOKED',
  estimatedWaitMinutes: 5,
  hasFeedback: false,
};

const STAFF_ACCOUNT: Account = {
  userId: 2,
  fullName: 'Maya Chen',
  role: 'STAFF',
  organizationId: 1,
  staffId: 1,
  organizationName: 'Riverside College',
};

function renderAgenda(): void {
  renderWithTheme(
    <QueryClientProvider client={new QueryClient()}>
      <SessionContext
        value={{
          account: STAFF_ACCOUNT,
          isLoading: false,
          signIn: vi.fn(),
          signOut: vi.fn(),
        }}
      >
        <StaffAgendaPage />
      </SessionContext>
    </QueryClientProvider>,
  );
}

describe('StaffAgendaPage (UC-8)', () => {
  beforeEach(() => {
    vi.mocked(updateStatus).mockReset();
    vi.mocked(updateStatus).mockResolvedValue({ ...BOOKED, status: 'NO_SHOW' });
    vi.mocked(getStaffAgenda).mockResolvedValue({
      date: '2026-11-23',
      staffId: 1,
      workingHours: null,
      appointments: [BOOKED],
    });
  });

  it('records a no-show only after the question is answered', async () => {
    renderAgenda();

    await userEvent.click(await screen.findByRole('button', { name: 'Mark no-show' }));
    const dialog = await screen.findByRole('dialog', { name: /^Mark Alex Morgan as a no-show\?/ });
    expect(updateStatus).not.toHaveBeenCalled();

    await userEvent.click(within(dialog).getByRole('button', { name: 'Mark no-show' }));

    expect(updateStatus).toHaveBeenCalledWith(103, 'NO_SHOW');
    await waitFor(() => {
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    });
  });

  it('leaves the appointment alone when the answer is no', async () => {
    renderAgenda();

    await userEvent.click(await screen.findByRole('button', { name: 'Check in' }));
    await userEvent.click(await screen.findByRole('button', { name: 'Not yet' }));

    expect(updateStatus).not.toHaveBeenCalled();
  });
});
