import { Button, Group, SegmentedControl, Select, Stack, Text } from '@mantine/core';
import { notifications } from '@mantine/notifications';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import dayjs from 'dayjs';
import { useState } from 'react';
import { cancelAppointment, listOrganizationAppointments } from '../../api/appointmentsApi';
import { listStaff } from '../../api/catalogApi';
import { DEFAULT_ORGANIZATION_ID } from '../../api/httpClient';
import type { Appointment } from '../../api/types';
import { formatDay, formatTimeRange } from '../../components/format';
import { Page } from '../../components/layout/Page';
import { Panel } from '../../components/layout/Panel';
import { useSession } from '../../components/session/SessionContext';
import { StatusBadge } from '../../components/StatusBadge';

const RANGE_OPTIONS = [
  { label: 'Day', value: '0' },
  { label: '7 days', value: '6' },
];

function useOwnerCancelMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (appointmentId: number) => cancelAppointment(appointmentId, 'Cancelled by owner'),
    onSuccess: async () => {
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
  return {
    staffChoices: (staffQuery.data ?? []).map((member) => ({
      value: String(member.staffId),
      label: member.fullName,
    })),
    appointments: appointmentsQuery.data ?? [],
  };
}

/** UC-14: owner view of organization appointments for a day or week with staff filter. */
export function TeamSchedulePage(): React.JSX.Element {
  const { account } = useSession();
  const organizationId = account?.organizationId ?? DEFAULT_ORGANIZATION_ID;
  const [from, setFrom] = useState(() => dayjs().format('YYYY-MM-DD'));
  const [spanDays, setSpanDays] = useState('6');
  const [staffFilter, setStaffFilter] = useState<string | null>(null);
  const to = dayjs(from).add(Number(spanDays), 'day').format('YYYY-MM-DD');
  const schedule = useTeamScheduleData(organizationId, from, to, staffFilter);
  const cancelMutation = useOwnerCancelMutation();

  return (
    <Page
      title="Team schedule"
      subtitle={`${formatDay(from)} – ${formatDay(to)}`}
      actions={
        <ScheduleNavControls
          from={from}
          spanDays={spanDays}
          onChangeFrom={setFrom}
          onChangeSpan={setSpanDays}
        />
      }
    >
      <Select
        label="Filter by staff"
        placeholder="All staff members"
        clearable
        w={260}
        maw="100%"
        data={schedule.staffChoices}
        value={staffFilter}
        onChange={setStaffFilter}
      />
      <TeamAppointmentList
        appointments={schedule.appointments}
        isCancelling={cancelMutation.isPending}
        onCancel={(appointmentId) => {
          cancelMutation.mutate(appointmentId);
        }}
      />
    </Page>
  );
}

function ScheduleNavControls({
  from,
  spanDays,
  onChangeFrom,
  onChangeSpan,
}: Readonly<{
  from: string;
  spanDays: string;
  onChangeFrom: (nextFrom: string) => void;
  onChangeSpan: (nextSpan: string) => void;
}>): React.JSX.Element {
  const step = Number(spanDays) + 1;
  const shift = (delta: number): void => {
    onChangeFrom(dayjs(from).add(delta, 'day').format('YYYY-MM-DD'));
  };
  const goPrev = (): void => {
    shift(-step);
  };
  const goToday = (): void => {
    onChangeFrom(dayjs().format('YYYY-MM-DD'));
  };
  const goNext = (): void => {
    shift(step);
  };
  return (
    <Group gap="xs" wrap="wrap">
      <SegmentedControl
        data={RANGE_OPTIONS}
        value={spanDays}
        onChange={onChangeSpan}
        aria-label="Range"
      />
      <Button variant="default" size="xs" onClick={goPrev}>
        Previous
      </Button>
      <Button variant="default" size="xs" onClick={goToday}>
        Today
      </Button>
      <Button variant="default" size="xs" onClick={goNext}>
        Next
      </Button>
    </Group>
  );
}

function TeamAppointmentList({
  appointments,
  isCancelling,
  onCancel,
}: Readonly<{
  appointments: Appointment[];
  isCancelling: boolean;
  onCancel: (appointmentId: number) => void;
}>): React.JSX.Element {
  if (appointments.length === 0) {
    return <Text c="dimmed">No appointments scheduled for this period.</Text>;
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
              {appointment.status === 'BOOKED' && (
                <Button
                  variant="subtle"
                  color="red"
                  size="xs"
                  loading={isCancelling}
                  onClick={() => {
                    onCancel(appointment.appointmentId);
                  }}
                >
                  Cancel
                </Button>
              )}
            </Group>
          </Group>
        </Panel>
      ))}
    </Stack>
  );
}
