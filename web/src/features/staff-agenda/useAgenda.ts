import { notifications } from '@mantine/notifications';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import dayjs from 'dayjs';
import { useState } from 'react';
import { getStaffAgenda, updateStatus } from '../../api/appointmentsApi';
import type { Appointment, AppointmentStatus, WorkingHours } from '../../api/types';
import { firstWorkingDay } from '../../api/workingDays';
import { useSession } from '../../components/session/SessionContext';
import type { PendingStatus } from './StatusDialog';
import { isStillOpen } from './waitingCustomers';

export interface AgendaState {
  staffName: string;
  staffPhotoUrl: string | null;
  day: string;
  setDay: (day: string) => void;
  workingHours: WorkingHours | null;
  appointments: Appointment[];
  remaining: Appointment[];
  selected: Appointment | undefined;
  setSelectedId: (appointmentId: number) => void;
  /** Waiting for the staff member's yes; `null` when nothing is being asked. */
  pending: PendingStatus | null;
  askStatus: (status: AppointmentStatus) => void;
  dropStatus: () => void;
  recordStatus: () => void;
  isSaving: boolean;
}

/** The change waiting for a yes, and recording it (UC-8). */
function useStatusChange() {
  const queryClient = useQueryClient();
  const [pending, setPending] = useState<PendingStatus | null>(null);
  const recording = useMutation({
    mutationFn: ({ appointment, status }: PendingStatus) =>
      updateStatus(appointment.appointmentId, status),
    onSuccess: async (updated) => {
      setPending(null);
      notifications.show({ title: 'Status updated', message: updated.customerName });
      await queryClient.invalidateQueries({ queryKey: ['agenda'] });
    },
    onError: (error) => {
      notifications.show({ color: 'red', title: 'Status not updated', message: error.message });
    },
  });
  return {
    pending,
    setPending,
    dropStatus: () => {
      setPending(null);
    },
    recordStatus: () => {
      if (pending !== null) {
        recording.mutate(pending);
      }
    },
    isSaving: recording.isPending,
  };
}

/** The picture comes with the appointments, so it is kept while another day loads or is empty. */
function useStaffPhotoUrl(appointments: Appointment[]): string | null {
  const [photoUrl, setPhotoUrl] = useState<string | null>(null);
  const loadedPhotoUrl = appointments[0]?.staffPhotoUrl;
  if (loadedPhotoUrl !== undefined && loadedPhotoUrl !== photoUrl) {
    setPhotoUrl(loadedPhotoUrl);
  }
  return photoUrl;
}

/** One day's appointments for the signed-in staff member and the status change action (UC-8). */
export function useAgenda(): AgendaState {
  const { account } = useSession();
  const staffId = account?.staffId ?? null;
  const [day, setDay] = useState(() => dayjs().format('YYYY-MM-DD') || firstWorkingDay());
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const { setPending, ...statusChange } = useStatusChange();

  const agenda = useQuery({
    queryKey: ['agenda', staffId, day],
    queryFn: () => getStaffAgenda(staffId ?? 0, day),
    enabled: staffId !== null,
  });

  const appointments: Appointment[] = agenda.data?.appointments ?? [];
  const staffPhotoUrl = useStaffPhotoUrl(appointments);
  const remaining = appointments.filter(isStillOpen);
  const selected =
    appointments.find((appointment) => appointment.appointmentId === selectedId) ?? remaining[0];

  const askStatus = (status: AppointmentStatus): void => {
    if (selected !== undefined && status !== 'BOOKED' && status !== 'CANCELLED') {
      setPending({ appointment: selected, status });
    }
  };

  return {
    staffName: account?.fullName ?? '',
    staffPhotoUrl,
    day,
    setDay,
    workingHours: agenda.data?.workingHours ?? null,
    appointments,
    remaining,
    selected,
    setSelectedId,
    askStatus,
    ...statusChange,
  };
}
