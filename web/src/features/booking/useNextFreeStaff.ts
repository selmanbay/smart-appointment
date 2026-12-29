import { useQuery, type UseQueryResult } from '@tanstack/react-query';
import { listStaffOptions } from '../../api/appointmentsApi';
import type { StaffOption } from '../../api/types';
import { DAYS_IN_WEEK, shiftDay } from '../../components/schedule/days';
import type { BookingWindow } from '../../components/schedule/useBookingWindow';

/**
 * Staff are chosen before a day, while the API ranks them per day (UC-18). So the days are read in
 * order until everyone has a free time, and each day keeps the order of the API.
 */
async function findNextFreeStaff(
  serviceId: number,
  { firstDay, lastDay }: BookingWindow,
): Promise<StaffOption[]> {
  const free: StaffOption[] = [];
  let withoutTime: StaffOption[] = [];
  for (let offset = 0; offset < DAYS_IN_WEEK; offset += 1) {
    const day = shiftDay(firstDay, offset);
    if (lastDay !== null && day > lastDay) {
      break;
    }
    const remaining = (await listStaffOptions(serviceId, day)).filter(
      (option) => !free.some((found) => found.staffId === option.staffId),
    );
    free.push(...remaining.filter((option) => option.nextFreeTime !== ''));
    withoutTime = remaining.filter((option) => option.nextFreeTime === '');
    if (withoutTime.length === 0) {
      break;
    }
  }
  return [...free, ...withoutTime];
}

/** Everyone who provides the service, with their next free time in the coming week. */
export function useNextFreeStaff(
  serviceId: number,
  bookingWindow: BookingWindow,
): UseQueryResult<StaffOption[]> {
  return useQuery({
    queryKey: ['staff-options', serviceId, bookingWindow],
    queryFn: () => findNextFreeStaff(serviceId, bookingWindow),
  });
}
