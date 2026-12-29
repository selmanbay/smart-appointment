import { useQuery } from '@tanstack/react-query';
import { listSlots } from '../../api/appointmentsApi';
import { getWorkingHours } from '../../api/scheduleApi';
import type { Slot, WorkingHours } from '../../api/types';
import { toDayOfWeek } from './days';

export interface DayTimesRequest {
  staffId: number;
  serviceId: number;
  day: string;
}

export interface DayTimesResult {
  slots: Slot[];
  /** Null on a day off; undefined when the hours could not be loaded, which never blocks booking. */
  workingHours: WorkingHours | null | undefined;
  isLoading: boolean;
  isError: boolean;
}

/** One staff member's free slots and working hours on a day. */
export function useDayTimes({ staffId, serviceId, day }: DayTimesRequest): DayTimesResult {
  const slotsQuery = useQuery({
    queryKey: ['slots', staffId, serviceId, day],
    queryFn: () => listSlots(staffId, serviceId, day),
  });
  const { data: week } = useQuery({
    queryKey: ['working-hours', staffId],
    queryFn: () => getWorkingHours(staffId),
  });
  return {
    slots: slotsQuery.data ?? [],
    workingHours:
      week === undefined
        ? undefined
        : (week.find((hours) => hours.dayOfWeek === toDayOfWeek(day)) ?? null),
    isLoading: slotsQuery.isPending,
    isError: slotsQuery.isError,
  };
}
