import { Notifications } from '@mantine/notifications';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { listDurationSuggestions } from '../../api/analyticsApi';
import { updateService } from '../../api/catalogApi';
import type { DurationSuggestion } from '../../api/types';
import { renderWithTheme } from '../../test/renderWithTheme';
import { DurationSuggestions } from './DurationSuggestions';

vi.mock('../../api/analyticsApi');
vi.mock('../../api/catalogApi');

const ADVISING: DurationSuggestion = {
  serviceId: 1,
  serviceName: 'Academic advising',
  measuredAppointments: 481,
  measuredDays: 90,
  medianDurationMinutes: 33.8,
  runMinutes: 180,
  current: { durationMinutes: 30, meanWaitMinutesByPosition: [0, 4.4, 8.7, 12.8, 16.9, 21] },
  suggested: { durationMinutes: 35, meanWaitMinutesByPosition: [0, 1.4, 2.4, 3.2, 3.8] },
};
const DOCUMENTS: DurationSuggestion = {
  ...ADVISING,
  serviceId: 2,
  serviceName: 'Document request',
  current: { durationMinutes: 15, meanWaitMinutesByPosition: [0, 7] },
  suggested: { durationMinutes: 20, meanWaitMinutesByPosition: [0, 0] },
};

function renderSuggestions(): void {
  renderWithTheme(
    <QueryClientProvider client={new QueryClient()}>
      <Notifications />
      <DurationSuggestions organizationId={1} />
    </QueryClientProvider>,
  );
}

describe('DurationSuggestions (UC-12)', () => {
  beforeEach(() => {
    vi.mocked(listDurationSuggestions).mockReset();
    vi.mocked(updateService).mockReset();
  });

  it('shows what the first service needs and what that costs', async () => {
    vi.mocked(listDurationSuggestions).mockResolvedValue([ADVISING]);
    renderSuggestions();

    expect(
      await screen.findByRole('heading', { name: 'Academic advising needs 35 min, not 30' }),
    ).toBeInTheDocument();
    expect(screen.getByText('Visits usually take 34 min.')).toBeInTheDocument();
    expect(screen.getByText('21 min')).toBeInTheDocument();
    expect(screen.getByText('4 min')).toBeInTheDocument();
    expect(screen.getByText('6 → 5')).toBeInTheDocument();
    expect(screen.queryByRole('radio')).not.toBeInTheDocument();
  });

  it('switches between the services that need a change', async () => {
    vi.mocked(listDurationSuggestions).mockResolvedValue([ADVISING, DOCUMENTS]);
    renderSuggestions();

    await userEvent.click(await screen.findByRole('radio', { name: 'Document request' }));

    expect(
      screen.getByRole('heading', { name: 'Document request needs 20 min, not 15' }),
    ).toBeInTheDocument();
    expect(screen.getByText('No wait')).toBeInTheDocument();
  });

  it('changes the duration only after the owner confirms, and can take it back', async () => {
    vi.mocked(listDurationSuggestions).mockResolvedValueOnce([ADVISING]).mockResolvedValue([]);
    vi.mocked(updateService).mockResolvedValue({
      serviceId: 1,
      name: 'Academic advising',
      description: '',
      durationMinutes: 35,
    });
    renderSuggestions();

    await userEvent.click(await screen.findByRole('button', { name: 'Change to 35 min' }));
    const dialog = await screen.findByRole('dialog', {
      name: /Change Academic advising to 35 min\?/,
    });
    expect(updateService).not.toHaveBeenCalled();

    await userEvent.click(within(dialog).getByRole('button', { name: 'Change to 35 min' }));

    expect(updateService).toHaveBeenCalledWith(1, { expectedDurationMinutes: 35 });
    await waitFor(() => {
      expect(screen.queryByRole('heading', { name: /needs 35 min/ })).not.toBeInTheDocument();
    });

    await userEvent.click(await screen.findByRole('button', { name: 'Undo' }));

    expect(updateService).toHaveBeenLastCalledWith(1, { expectedDurationMinutes: 30 });
  });
});
