import { notifications } from '@mantine/notifications';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import dayjs from 'dayjs';
import { useState } from 'react';
import { getStaffAgenda, updateStatus } from '../../api/appointmentsApi';
import type { Appointment, AppointmentStatus, WorkingHours } from '../../api/types';
import { firstWorkingDay } from '../../api/workingDays';
import { useSession } from '../../components/session/SessionContext';

export interface AgendaState {
  day: string;
  setDay: (day: string) => void;
  workingHours: WorkingHours | null;
  appointments: Appointment[];
  remaining: Appointment[];
  selected: Appointment | undefined;
  setSelectedId: (appointmentId: number) => void;
  changeStatus: (status: AppointmentStatus) => void;
  isSaving: boolean;
}

const OPEN_STATUSES: AppointmentStatus[] = ['BOOKED', 'CHECKED_IN', 'IN_SERVICE'];

/** One day's appointments for the signed-in staff member and the status change action (UC-8). */
export function useAgenda(): AgendaState {
  const queryClient = useQueryClient();
  const { account } = useSession();
  const staffId = account?.staffId ?? null;
  const [day, setDay] = useState(() => dayjs().format('YYYY-MM-DD') || firstWorkingDay());
  const [selectedId, setSelectedId] = useState<number | null>(null);

  const agenda = useQuery({
    queryKey: ['agenda', staffId, day],
    queryFn: () => getStaffAgenda(staffId ?? 0, day),
    enabled: staffId !== null,
  });

  const statusChange = useMutation({
    mutationFn: (change: {
      appointmentId: number;
      status: Exclude<AppointmentStatus, 'BOOKED' | 'CANCELLED'>;
    }) => updateStatus(change.appointmentId, change.status),
    onSuccess: async () => {
      notifications.show({
        title: 'Status updated',
        message: 'The time was recorded for waiting-time estimates.',
      });
      await queryClient.invalidateQueries({ queryKey: ['agenda'] });
    },
    onError: (error) => {
      notifications.show({ color: 'red', title: 'Status not updated', message: error.message });
    },
  });

  const appointments: Appointment[] = agenda.data?.appointments ?? [];
  const remaining = appointments.filter((appointment) =>
    OPEN_STATUSES.includes(appointment.status),
  );
  const selected =
    appointments.find((appointment) => appointment.appointmentId === selectedId) ?? remaining[0];

  const changeStatus = (status: AppointmentStatus): void => {
    if (selected !== undefined && status !== 'BOOKED' && status !== 'CANCELLED') {
      statusChange.mutate({ appointmentId: selected.appointmentId, status });
    }
  };

  return {
    day,
    setDay,
    workingHours: agenda.data?.workingHours ?? null,
    appointments,
    remaining,
    selected,
    setSelectedId,
    changeStatus,
    isSaving: statusChange.isPending,
  };
}
