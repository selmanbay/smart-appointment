import { Button, Group, SimpleGrid, Stack, Text } from '@mantine/core';
import { notifications } from '@mantine/notifications';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import dayjs from 'dayjs';
import { useState } from 'react';
import { cancelAppointment, listOrganizationAppointments } from '../../api/appointmentsApi';
import { listStaff } from '../../api/catalogApi';
import { DEFAULT_ORGANIZATION_ID } from '../../api/httpClient';
import type { Appointment } from '../../api/types';
import { firstWorkingDay } from '../../api/workingDays';
import { formatDay, formatTimeRange } from '../../components/format';
import { Page } from '../../components/layout/Page';
import { Panel } from '../../components/layout/Panel';
import { useSession } from '../../components/session/SessionContext';
import { StatusBadge } from '../../components/StatusBadge';
import { ScheduleToolbar } from './ScheduleToolbar';
import { TeamAppointmentModal } from './TeamAppointmentModal';
import { TeamCalendarGrid } from './TeamCalendarGrid';

function useOwnerCancelMutation(onDone: () => void) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (appointmentId: number) => cancelAppointment(appointmentId, 'Cancelled by owner'),
    onSuccess: async () => {
      onDone();
      notifications.show({
        title: 'Appointment cancelled',
        message: 'The customer has been notified by e-mail.',
      });
      await queryClient.invalidateQueries({ queryKey: ['team-schedule'] });
    },
    onError: (error) => {
      notifications.show({ color: 'red', title: 'Could not cancel', message: error.message });
    },
  });
}

function useTeamScheduleData(
  organizationId: number,
  from: string,
  to: string,
  staffFilter: string | null,
) {
  const selectedStaffId = staffFilter === null ? undefined : Number(staffFilter);
  const staffQuery = useQuery({
    queryKey: ['staff', organizationId],
    queryFn: () => listStaff(organizationId),
  });
  const appointmentsQuery = useQuery({
    queryKey: ['team-schedule', organizationId, from, to, selectedStaffId],
    queryFn: () => listOrganizationAppointments(organizationId, from, to, selectedStaffId),
  });
  const allStaff = (staffQuery.data ?? []).filter((member) => member.isActive);
  const visibleStaff =
    selectedStaffId === undefined
      ? allStaff
      : allStaff.filter((member) => member.staffId === selectedStaffId);
  return { allStaff, visibleStaff, appointments: appointmentsQuery.data ?? [] };
}

function useTeamScheduleState() {
  const { account } = useSession();
  const [from, setFrom] = useState(firstWorkingDay);
  const [spanDays, setSpanDays] = useState('0');
  const [staffFilter, setStaffFilter] = useState<string | null>(null);
  const [selected, setSelected] = useState<Appointment | null>(null);
  const to = dayjs(from).add(Number(spanDays), 'day').format('YYYY-MM-DD');
  const schedule = useTeamScheduleData(
    account?.organizationId ?? DEFAULT_ORGANIZATION_ID,
    from,
    to,
    staffFilter,
  );
  const cancelMutation = useOwnerCancelMutation(() => {
    setSelected(null);
  });
  const subtitle = spanDays === '0' ? formatDay(from) : `${formatDay(from)} – ${formatDay(to)}`;
  return {
    from,
    setFrom,
    subtitle,
    spanDays,
    setSpanDays,
    staffFilter,
    setStaffFilter,
    selected,
    setSelected,
    schedule,
    cancelMutation,
  };
}

/** UC-14: owner view of organization appointments as a multi-staff calendar chart (Day) or 7-day list. */
export function TeamSchedulePage(): React.JSX.Element {
  const state = useTeamScheduleState();

  return (
    <Page
      title="Team schedule"
      subtitle={state.subtitle}
      actions={
        <ScheduleToolbar
          from={state.from}
          spanDays={state.spanDays}
          staffFilter={state.staffFilter}
          staff={state.schedule.allStaff}
          onChangeFrom={state.setFrom}
          onChangeSpan={state.setSpanDays}
          onChangeStaff={state.setStaffFilter}
        />
      }
    >
      <ScheduleSummaryStrip
        appointments={state.schedule.appointments}
        staffCount={state.schedule.visibleStaff.length}
      />
      {state.spanDays === '0' ? (
        <TeamCalendarGrid
          day={state.from}
          staff={state.schedule.visibleStaff}
          appointments={state.schedule.appointments}
          onSelectAppointment={state.setSelected}
        />
      ) : (
        <TeamAppointmentList
          appointments={state.schedule.appointments}
          onSelect={state.setSelected}
        />
      )}
      <TeamAppointmentModal
        appointment={state.selected}
        isCancelling={state.cancelMutation.isPending}
        onClose={() => {
          state.setSelected(null);
        }}
        onCancel={(appointmentId) => {
          state.cancelMutation.mutate(appointmentId);
        }}
      />
    </Page>
  );
}

function ScheduleSummaryStrip({
  appointments,
  staffCount,
}: Readonly<{ appointments: Appointment[]; staffCount: number }>): React.JSX.Element {
  const completed = appointments.filter((entry) => entry.status === 'COMPLETED').length;
  const active = appointments.filter((entry) =>
    ['BOOKED', 'CHECKED_IN', 'IN_SERVICE'].includes(entry.status),
  ).length;
  const cards = [
    { label: 'Appointments', value: String(appointments.length), detail: 'in this view' },
    { label: 'Staff on duty', value: String(staffCount), detail: 'in this view' },
    { label: 'Upcoming / active', value: String(active), detail: 'booked or in progress' },
    { label: 'Completed', value: String(completed), detail: 'in this view' },
  ];
  return (
    <SimpleGrid cols={{ base: 2, md: 4 }} spacing="md">
      {cards.map((card) => (
        <Panel key={card.label}>
          <Stack gap={4}>
            <Text size="xs" c="dimmed">
              {card.label}
            </Text>
            <Text size="xl" fw={600}>
              {card.value}
            </Text>
            <Text size="xs" c="dimmed">
              {card.detail}
            </Text>
          </Stack>
        </Panel>
      ))}
    </SimpleGrid>
  );
}

function TeamAppointmentList({
  appointments,
  onSelect,
}: Readonly<{
  appointments: Appointment[];
  onSelect: (appointment: Appointment) => void;
}>): React.JSX.Element {
  if (appointments.length === 0) {
    return (
      <Panel>
        <Text c="dimmed">No appointments scheduled for this period.</Text>
      </Panel>
    );
  }
  return (
    <Stack gap="sm">
      {appointments.map((appointment) => (
        <Panel key={appointment.appointmentId}>
          <Group justify="space-between" align="flex-start" wrap="wrap" gap="sm">
            <Stack gap={4}>
              <Text fw={600}>
                {formatDay(appointment.start)} ·{' '}
                {formatTimeRange(appointment.start, appointment.end)}
              </Text>
              <Text size="sm" c="dimmed">
                {appointment.serviceName} · {appointment.staffName} · {appointment.customerName}
              </Text>
            </Stack>
            <Group gap="sm">
              <StatusBadge status={appointment.status} />
              <Button
                variant="default"
                size="xs"
                onClick={() => {
                  onSelect(appointment);
                }}
              >
                Details
              </Button>
            </Group>
          </Group>
        </Panel>
      ))}
    </Stack>
  );
}
