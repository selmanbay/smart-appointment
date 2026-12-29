import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import dayjs from 'dayjs';
import { MemoryRouter, Route, Routes } from 'react-router';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
  bookAppointment,
  listServices,
  listSlots,
  listStaffOptions,
} from '../../api/appointmentsApi';
import { getAppointmentRule } from '../../api/catalogApi';
import { getWorkingHours } from '../../api/scheduleApi';
import type { Appointment, Service, Slot, StaffOption } from '../../api/types';
import { renderWithTheme } from '../../test/renderWithTheme';
import { BookAppointmentPage } from './BookAppointmentPage';

vi.mock('../../api/appointmentsApi');
vi.mock('../../api/catalogApi');
vi.mock('../../api/scheduleApi');

const ADVISING: Service = {
  serviceId: 1,
  name: 'Academic advising',
  description: '',
  durationMinutes: 30,
};
const FINANCE: Service = { ...ADVISING, serviceId: 2, name: 'Financial aid' };
const TODAY = dayjs();
const SLOT: Slot = {
  start: TODAY.format('YYYY-MM-DDT09:30:00'),
  end: TODAY.format('YYYY-MM-DDT10:00:00'),
  remainingCapacity: 1,
  estimatedWaitMinutes: 6,
};
const MAYA: StaffOption = {
  staffId: 1,
  fullName: 'Maya Chen',
  title: 'Academic advisor',
  photoUrl: null,
  nextFreeTime: SLOT.start,
  estimatedWaitMinutes: 6,
  bookedSlots: 6,
  totalSlots: 14,
  meanRating: 4.7,
  isRecommended: true,
  recommendationReason: 'Shortest estimated wait',
};
const TOMORROW = TODAY.add(1, 'day');
const DANIEL: StaffOption = { ...MAYA, staffId: 2, fullName: 'Daniel Brooks', nextFreeTime: '' };
const BOOKED: Appointment = {
  appointmentId: 7,
  serviceName: ADVISING.name,
  staffName: MAYA.fullName,
  customerName: 'Alex Morgan',
  start: SLOT.start,
  end: SLOT.end,
  status: 'BOOKED',
  estimatedWaitMinutes: 6,
  hasFeedback: false,
};

function renderPage(): void {
  renderWithTheme(
    <QueryClientProvider
      client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}
    >
      <MemoryRouter initialEntries={['/book']}>
        <Routes>
          <Route path="/book" element={<BookAppointmentPage />} />
          <Route path="/appointments" element={<h1>My appointments</h1>} />
        </Routes>
      </MemoryRouter>
    </QueryClientProvider>,
  );
}

async function press(name: string): Promise<void> {
  await userEvent.click(await screen.findByRole('button', { name }));
}

async function chooseUpToConfirm(): Promise<void> {
  await press('Select Academic advising');
  await press('Select Maya Chen');
  await userEvent.click(await screen.findByRole('button', { name: /09:30–10:00/ }));
}

function listHeadings(): (string | null)[] {
  return screen.getAllByRole('heading', { level: 2 }).map((heading) => heading.textContent);
}

describe('BookAppointmentPage (UC-3)', () => {
  beforeEach(() => {
    vi.resetAllMocks();
    vi.mocked(listServices).mockResolvedValue([ADVISING, FINANCE]);
    vi.mocked(listStaffOptions).mockResolvedValue([MAYA]);
    vi.mocked(listSlots).mockResolvedValue([SLOT]);
    vi.mocked(getAppointmentRule).mockResolvedValue(null);
    vi.mocked(getWorkingHours).mockResolvedValue([
      {
        dayOfWeek: TODAY.day() === 0 ? 7 : TODAY.day(),
        startTime: '09:00',
        endTime: '16:00',
        breakStart: '12:00',
        breakEnd: '13:00',
      },
    ]);
  });

  it('keeps one step open and closes it to one line once it is answered', async () => {
    renderPage();
    expect(listHeadings()).toEqual(['Service']);

    await press('Select Academic advising');
    expect(listHeadings()).toEqual(['Staff']);
    expect(screen.getByRole('heading', { name: 'Staff' })).toHaveFocus();
    expect(screen.getByText('Academic advising, 30 min')).toBeInTheDocument();

    await press('Select Maya Chen');
    expect(listHeadings()).toEqual(['Date and time']);

    await userEvent.click(await screen.findByRole('button', { name: /09:30–10:00/ }));
    expect(listHeadings()).toEqual(['Confirm']);
  });

  it('labels the facts of every staff member', async () => {
    renderPage();
    await press('Select Academic advising');

    const maya = within(await screen.findByRole('group', { name: 'Maya Chen' }));
    expect(maya.getByText('Estimated wait')).toBeInTheDocument();
    expect(maya.getByText('6 min')).toBeInTheDocument();
    expect(maya.getByText('Next free time')).toBeInTheDocument();
    expect(maya.getByText(TODAY.format('ddd D MMM, [09:30]'))).toBeInTheDocument();
  });

  it('looks at the following days until everyone has a free time', async () => {
    vi.mocked(listStaffOptions)
      .mockResolvedValueOnce([MAYA, DANIEL])
      .mockResolvedValueOnce([
        { ...DANIEL, nextFreeTime: TOMORROW.format('YYYY-MM-DDT11:00:00') },
        { ...MAYA, nextFreeTime: TOMORROW.format('YYYY-MM-DDT09:00:00') },
      ]);
    renderPage();
    await press('Select Academic advising');

    const daniel = within(await screen.findByRole('group', { name: 'Daniel Brooks' }));
    expect(daniel.getByText(TOMORROW.format('ddd D MMM, [11:00]'))).toBeInTheDocument();
    expect(screen.getByText(TODAY.format('ddd D MMM, [09:30]'))).toBeInTheDocument();
    expect(listStaffOptions).toHaveBeenCalledTimes(2);
  });

  it('opens the times on the next free day, with the working hours', async () => {
    renderPage();
    await press('Select Academic advising');
    await press('Select Maya Chen');

    expect(
      screen.getByRole('button', { name: TODAY.format('dddd D MMMM'), pressed: true }),
    ).toBeInTheDocument();
    expect(await screen.findByText('09:00–12:00, 13:00–16:00')).toBeInTheDocument();
  });

  it('keeps booking possible when the hours cannot be loaded', async () => {
    vi.mocked(getWorkingHours).mockRejectedValue(new Error('unavailable'));
    renderPage();
    await press('Select Academic advising');
    await press('Select Maya Chen');

    expect(await screen.findByRole('button', { name: /09:30–10:00/ })).toBeInTheDocument();
  });

  it('drops the later choices when an earlier step is changed', async () => {
    renderPage();
    await chooseUpToConfirm();

    await press('Change staff');
    expect(listHeadings()).toEqual(['Staff']);
    expect(screen.queryByRole('button', { name: 'Change date and time' })).not.toBeInTheDocument();

    await press('Change service');
    expect(listHeadings()).toEqual(['Service']);
    expect(screen.getByRole('heading', { name: 'Service' })).toHaveFocus();
  });

  it('books the choices and leads to the appointments', async () => {
    vi.mocked(bookAppointment).mockResolvedValue(BOOKED);
    renderPage();
    await chooseUpToConfirm();
    await press('Confirm appointment');

    expect(await screen.findByRole('heading', { name: 'My appointments' })).toBeInTheDocument();
    expect(vi.mocked(bookAppointment).mock.calls[0]?.[0]).toEqual({
      serviceId: 1,
      staffId: 1,
      start: SLOT.start,
    });
  });

  it('asks for another time when the slot was taken meanwhile', async () => {
    vi.mocked(bookAppointment).mockRejectedValue(new Error('This time is taken.'));
    renderPage();
    await chooseUpToConfirm();
    await press('Confirm appointment');

    expect(await screen.findByRole('heading', { name: 'Date and time' })).toBeInTheDocument();
  });
});
