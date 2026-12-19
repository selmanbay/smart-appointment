import { Stack, Tabs, Text } from '@mantine/core';
import { notifications } from '@mantine/notifications';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import dayjs from 'dayjs';
import { useNavigate } from 'react-router';
import { listMyAppointments, updateStatus } from '../../api/appointmentsApi';
import type { Appointment } from '../../api/types';
import { Page } from '../../components/layout/Page';
import { useSession } from '../../components/session/SessionContext';
import { AppointmentCard } from './AppointmentCard';
import { FeedbackForm } from './FeedbackForm';
import { useRateAppointment } from './useRateAppointment';

function AppointmentList({
  appointments,
  emptyText,
  onCancel,
  onRate,
}: Readonly<{
  appointments: Appointment[];
  emptyText: string;
  onCancel?: (appointment: Appointment) => void;
  onRate?: (appointment: Appointment) => void;
}>): React.JSX.Element {
  const navigate = useNavigate();
  if (appointments.length === 0) {
    return <Text c="dimmed">{emptyText}</Text>;
  }
  return (
    <Stack gap="sm">
      {appointments.map((appointment) => (
        <AppointmentCard
          key={appointment.appointmentId}
          appointment={appointment}
          onReschedule={() => {
            void navigate('/book');
          }}
          onCancel={() => onCancel?.(appointment)}
          onRate={() => onRate?.(appointment)}
        />
      ))}
    </Stack>
  );
}

/** Past appointments, where a completed one can be rated once (UC-7). */
function PastAppointments({
  appointments,
}: Readonly<{ appointments: Appointment[] }>): React.JSX.Element {
  const rate = useRateAppointment();
  return (
    <>
      <AppointmentList
        appointments={appointments}
        emptyText="No past appointments yet."
        onRate={rate.open}
      />
      <FeedbackForm
        key={rate.target?.appointmentId ?? 'closed'}
        appointment={rate.target}
        isSaving={rate.isSaving}
        onSubmit={rate.submit}
        onClose={rate.close}
      />
    </>
  );
}

export function MyAppointmentsPage(): React.JSX.Element {
  const { account } = useSession();
  const queryClient = useQueryClient();
  const customerName = account?.fullName ?? '';
  const appointments = useQuery({
    queryKey: ['appointments', customerName],
    queryFn: () => listMyAppointments(customerName),
  });
  const cancel = useMutation({
    mutationFn: (appointment: Appointment) => updateStatus(appointment.appointmentId, 'CANCELLED'),
    onSuccess: async () => {
      notifications.show({
        title: 'Appointment cancelled',
        message: 'The time is free for others again.',
      });
      await queryClient.invalidateQueries({ queryKey: ['appointments'] });
    },
  });
  const now = dayjs();
  const all = appointments.data ?? [];
  const upcoming = all.filter(
    (appointment) => appointment.status === 'BOOKED' && dayjs(appointment.end).isAfter(now),
  );
  const past = all.filter((appointment) => !upcoming.includes(appointment));

  return (
    <Page title="My appointments">
      <Tabs defaultValue="upcoming">
        <Tabs.List mb="lg">
          <Tabs.Tab value="upcoming">Upcoming ({upcoming.length})</Tabs.Tab>
          <Tabs.Tab value="past">Past ({past.length})</Tabs.Tab>
        </Tabs.List>
        <Tabs.Panel value="upcoming">
          <AppointmentList
            appointments={upcoming}
            emptyText="No upcoming appointments."
            onCancel={(appointment) => {
              cancel.mutate(appointment);
            }}
          />
        </Tabs.Panel>
        <Tabs.Panel value="past">
          <PastAppointments appointments={past} />
        </Tabs.Panel>
      </Tabs>
    </Page>
  );
}
