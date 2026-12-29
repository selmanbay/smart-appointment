import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import dayjs from 'dayjs';
import { beforeEach, expect, test, vi } from 'vitest';
import { listSlots, listStaffOptions } from '../../api/appointmentsApi';
import { getAppointmentRule } from '../../api/catalogApi';
import { getWorkingHours } from '../../api/scheduleApi';
import type { Appointment } from '../../api/types';
import { renderWithTheme } from '../../test/renderWithTheme';
import { ReschedulePanel } from './ReschedulePanel';

vi.mock('../../api/appointmentsApi');
vi.mock('../../api/catalogApi');
vi.mock('../../api/scheduleApi');

const TODAY = dayjs();
const NEW_START = TODAY.format('YYYY-MM-DDT14:00:00');
const BOOKED: Appointment = {
  appointmentId: 7,
  serviceId: 1,
  serviceName: 'Academic advising',
  staffId: 4,
  staffName: 'Maya Chen',
  customerName: 'Alex Morgan',
  start: TODAY.format('YYYY-MM-DDT09:30:00'),
  end: TODAY.format('YYYY-MM-DDT10:00:00'),
  status: 'BOOKED',
  estimatedWaitMinutes: 6,
  hasFeedback: false,
};

beforeEach(() => {
  vi.mocked(listStaffOptions).mockResolvedValue([]);
  vi.mocked(getAppointmentRule).mockResolvedValue(null);
  vi.mocked(getWorkingHours).mockRejectedValue(new Error('unavailable'));
  vi.mocked(listSlots).mockResolvedValue([
    {
      start: NEW_START,
      end: TODAY.format('YYYY-MM-DDT14:30:00'),
      remainingCapacity: 1,
      estimatedWaitMinutes: 3,
    },
  ]);
});

test('asks for the day, then the time, then the confirmation (UC-4)', async () => {
  const onConfirm = vi.fn();
  renderWithTheme(
    <QueryClientProvider client={new QueryClient()}>
      <ReschedulePanel
        appointment={BOOKED}
        isSaving={false}
        onConfirm={onConfirm}
        onClose={vi.fn()}
      />
    </QueryClientProvider>,
  );
  expect(screen.queryByRole('heading', { name: 'New time' })).not.toBeInTheDocument();

  await userEvent.click(screen.getByRole('button', { name: TODAY.format('dddd D MMMM') }));
  expect(screen.queryByRole('heading', { name: 'New day' })).not.toBeInTheDocument();
  await userEvent.click(await screen.findByRole('button', { name: /14:00–14:30/ }));

  expect(screen.getByText('14:00–14:30 with Maya Chen')).toBeInTheDocument();
  await userEvent.click(screen.getByRole('button', { name: 'Move appointment' }));
  expect(onConfirm).toHaveBeenCalledWith({ staffId: 4, start: NEW_START });
});
