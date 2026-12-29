import { useQuery } from '@tanstack/react-query';
import { getAppointmentRule } from '../../api/catalogApi';
import { shiftDay, toDay } from './days';

export interface BookingWindow {
  firstDay: string;
  lastDay: string | null;
}

/** The days a service can be booked: from today until its advance limit (SRS appointment rule). */
export function useBookingWindow(serviceId: number | null): BookingWindow {
  const { data: rule } = useQuery({
    queryKey: ['service-rule', serviceId],
    queryFn: () => getAppointmentRule(serviceId ?? 0),
    enabled: serviceId !== null,
  });
  const firstDay = toDay(undefined);
  const maxAdvanceDays = rule?.maxAdvanceDays ?? null;
  return { firstDay, lastDay: maxAdvanceDays === null ? null : shiftDay(firstDay, maxAdvanceDays) };
}
