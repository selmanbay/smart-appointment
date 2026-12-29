import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { WaitingEstimate } from '../../api/types';
import { getWaitingEstimate, setWaitingEstimate } from '../../api/waitingEstimateApi';
import { renderWithTheme } from '../../test/renderWithTheme';
import { WaitingEstimateTab } from './WaitingEstimateTab';

vi.mock('../../api/waitingEstimateApi', () => ({
  getWaitingEstimate: vi.fn(),
  setWaitingEstimate: vi.fn(),
}));

const setMock = vi.mocked(setWaitingEstimate);

const ESTIMATE: WaitingEstimate = {
  lastServiceWeight: 0.05,
  trainingServices: 30,
  services: [
    {
      serviceId: 1,
      serviceName: 'Academic advising',
      completedServices: 142,
      isEstimateReady: true,
      meanDurationMinutes: 24.2,
      servicesPerHour: 2.48,
      distribution: 'GAMMA',
      noShowRate: 0.08,
    },
    {
      serviceId: 2,
      serviceName: 'Document request',
      completedServices: 12,
      isEstimateReady: false,
      meanDurationMinutes: null,
      servicesPerHour: null,
      distribution: null,
      noShowRate: 0,
    },
  ],
};

async function renderTab(): Promise<void> {
  renderWithTheme(
    <QueryClientProvider client={new QueryClient()}>
      <WaitingEstimateTab organizationId={1} />
    </QueryClientProvider>,
  );
  await screen.findByText('Academic advising');
}

describe('WaitingEstimateTab (F9)', () => {
  beforeEach(() => {
    vi.mocked(getWaitingEstimate).mockResolvedValue(ESTIMATE);
    setMock.mockReset();
    setMock.mockImplementation((_organizationId, settings) =>
      Promise.resolve({ ...ESTIMATE, ...settings }),
    );
  });

  it('shows what each service has learned', async () => {
    await renderTab();

    expect(screen.getByText('142 records')).toBeInTheDocument();
    expect(screen.getByText('Gamma')).toBeInTheDocument();
    expect(screen.getByText('2.5')).toBeInTheDocument();
    expect(screen.getByText('12 of 30 records')).toBeInTheDocument();
    expect(screen.getAllByRole('progressbar')).toHaveLength(1);
  });

  it('applies changed settings on Save', async () => {
    await renderTab();
    expect(screen.getByRole('button', { name: 'Save' })).toBeDisabled();

    await userEvent.click(screen.getByLabelText('10%'));
    const trainingCount = screen.getByLabelText('Completed services before estimates show');
    await userEvent.clear(trainingCount);
    await userEvent.type(trainingCount, '50');
    await userEvent.click(screen.getByRole('button', { name: 'Save' }));

    await waitFor(() => {
      expect(setMock).toHaveBeenCalledWith(1, { lastServiceWeight: 0.1, trainingServices: 50 });
    });
  });

  it('does not save a count outside the limits', async () => {
    await renderTab();

    await userEvent.clear(screen.getByLabelText('Completed services before estimates show'));

    expect(screen.getByText('Enter a number from 5 to 500')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Save' })).toBeDisabled();
  });
});
