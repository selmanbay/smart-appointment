import { Button, Stack, Tabs, Text } from '@mantine/core';
import { notifications } from '@mantine/notifications';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { Link } from 'react-router';
import {
  cancelAppointment,
  listMyAppointments,
  rescheduleAppointment,
} from '../../api/appointmentsApi';
import type { Appointment, RescheduleRequest } from '../../api/types';
import { Page } from '../../components/layout/Page';
import { Rows } from '../../components/layout/Rows';
import { AppointmentCard } from './AppointmentCard';
import { CancelDialog } from './CancelDialog';
import { Destination } from './Destination';
import { FeedbackForm } from './FeedbackForm';
import { PastAppointment } from './PastAppointment';
import { ReschedulePanel } from './ReschedulePanel';
import { useRateAppointment } from './useRateAppointment';

function useCancelMutation(onDone: () => void) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ appointmentId, reason }: { appointmentId: number; reason: string }) =>
      cancelAppointment(appointmentId, reason),
    onSuccess: async () => {
      onDone();
      notifications.show({
        title: 'Appointment cancelled',
        message: 'The time is free for others again.',
      });
      await queryClient.invalidateQueries({ queryKey: ['appointments'] });
    },
    onError: (error) => {
      notifications.show({ color: 'red', title: 'Could not cancel', message: error.message });
    },
  });
}

function useRescheduleMutation(onDone: () => void) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      appointmentId,
      request,
    }: {
      appointmentId: number;
      request: RescheduleRequest;
    }) => rescheduleAppointment(appointmentId, request),
    onSuccess: async () => {
      onDone();
      notifications.show({
        title: 'Appointment moved',
        message: 'Your updated confirmation e-mail is on its way.',
      });
      await queryClient.invalidateQueries({ queryKey: ['appointments'] });
    },
    onError: (error) => {
      notifications.show({ color: 'red', title: 'Could not reschedule', message: error.message });
    },
  });
}

function UpcomingItem({
  appointment,
  isRescheduling,
  isSavingReschedule,
  onRequestCancel,
  onToggleReschedule,
  onConfirmReschedule,
}: Readonly<{
  appointment: Appointment;
  isRescheduling: boolean;
  isSavingReschedule: boolean;
  onRequestCancel: () => void;
  onToggleReschedule: () => void;
  onConfirmReschedule: (request: RescheduleRequest) => void;
}>): React.JSX.Element {
  return (
    <AppointmentCard
      appointment={appointment}
      isRescheduling={isRescheduling}
      onCancel={onRequestCancel}
      onReschedule={onToggleReschedule}
      rescheduleContent={
        <ReschedulePanel
          appointment={appointment}
          isSaving={isSavingReschedule}
          onClose={onToggleReschedule}
          onConfirm={onConfirmReschedule}
        />
      }
    />
  );
}

function useUpcomingState() {
  const [cancelTarget, setCancelTarget] = useState<Appointment | null>(null);
  const [rescheduleId, setRescheduleId] = useState<number | null>(null);
  const cancelMutation = useCancelMutation(() => {
    setCancelTarget(null);
  });
  const rescheduleMutation = useRescheduleMutation(() => {
    setRescheduleId(null);
  });
  const toggleReschedule = (id: number): void => {
    setRescheduleId((current) => (current === id ? null : id));
  };
  return {
    cancelTarget,
    setCancelTarget,
    rescheduleId,
    toggleReschedule,
    cancelMutation,
    rescheduleMutation,
  };
}

function UpcomingAppointments({
  appointments,
}: Readonly<{ appointments: Appointment[] }>): React.JSX.Element {
  const state = useUpcomingState();

  if (appointments.length === 0) {
    return <NothingBooked />;
  }

  return (
    <>
      <Stack gap="lg">
        {appointments.map((appointment) => (
          <UpcomingItem
            key={appointment.appointmentId}
            appointment={appointment}
            isRescheduling={state.rescheduleId === appointment.appointmentId}
            isSavingReschedule={state.rescheduleMutation.isPending}
            onRequestCancel={() => {
              state.setCancelTarget(appointment);
            }}
            onToggleReschedule={() => {
              state.toggleReschedule(appointment.appointmentId);
            }}
            onConfirmReschedule={(request) => {
              state.rescheduleMutation.mutate({
                appointmentId: appointment.appointmentId,
                request,
              });
            }}
          />
        ))}
        <Destination />
      </Stack>
      <CancelDialog
        appointment={state.cancelTarget}
        isSaving={state.cancelMutation.isPending}
        onClose={() => {
          state.setCancelTarget(null);
        }}
        onConfirm={(reason) => {
          if (state.cancelTarget !== null) {
            state.cancelMutation.mutate({
              appointmentId: state.cancelTarget.appointmentId,
              reason,
            });
          }
        }}
      />
    </>
  );
}

function NothingBooked(): React.JSX.Element {
  return (
    <Stack align="flex-start">
      <Text>Nothing booked at the moment.</Text>
      <Button component={Link} to="/book">
        Book appointment
      </Button>
    </Stack>
  );
}

/** Past appointments, where a completed one can be rated once (UC-7). */
function PastAppointments({
  appointments,
}: Readonly<{ appointments: Appointment[] }>): React.JSX.Element {
  const rate = useRateAppointment();
  if (appointments.length === 0) {
    return <Text c="dimmed">No past appointments yet.</Text>;
  }
  return (
    <>
      <Rows>
        {appointments.map((appointment) => (
          <PastAppointment
            key={appointment.appointmentId}
            appointment={appointment}
            onRate={() => {
              rate.open(appointment);
            }}
          />
        ))}
      </Rows>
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
  const upcomingQuery = useQuery({
    queryKey: ['appointments', 'UPCOMING'],
    queryFn: () => listMyAppointments('UPCOMING'),
  });
  const pastQuery = useQuery({
    queryKey: ['appointments', 'PAST'],
    queryFn: () => listMyAppointments('PAST'),
  });
  const upcoming = upcomingQuery.data ?? [];
  const past = pastQuery.data ?? [];

  return (
    <Page title="My appointments">
      <Tabs defaultValue="upcoming">
        <Tabs.List mb={32}>
          <Tabs.Tab value="upcoming">Upcoming ({upcoming.length})</Tabs.Tab>
          <Tabs.Tab value="past">Past ({past.length})</Tabs.Tab>
        </Tabs.List>
        <Tabs.Panel value="upcoming">
          <UpcomingAppointments appointments={upcoming} />
        </Tabs.Panel>
        <Tabs.Panel value="past">
          <PastAppointments appointments={past} />
        </Tabs.Panel>
      </Tabs>
    </Page>
  );
}
