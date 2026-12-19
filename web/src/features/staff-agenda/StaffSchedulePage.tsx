import { Alert, Button, Group, Select, Stack, Switch, Text, TextInput } from '@mantine/core';
import { notifications } from '@mantine/notifications';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState, type ChangeEvent } from 'react';
import { ApiError } from '../../api/httpClient';
import {
  createScheduleChangeRequest,
  getWorkingHours,
  setWorkingHours,
} from '../../api/scheduleApi';
import type { Appointment, WorkingHours } from '../../api/types';
import { formatDay, formatTimeRange } from '../../components/format';
import { Page } from '../../components/layout/Page';
import { Panel } from '../../components/layout/Panel';
import { Section } from '../../components/layout/Section';
import { useSession } from '../../components/session/SessionContext';

const DAYS = [
  { value: 1, label: 'Monday' },
  { value: 2, label: 'Tuesday' },
  { value: 3, label: 'Wednesday' },
  { value: 4, label: 'Thursday' },
  { value: 5, label: 'Friday' },
  { value: 6, label: 'Saturday' },
  { value: 7, label: 'Sunday' },
];

const DAY_OPTIONS = DAYS.map((entry) => ({ value: String(entry.value), label: entry.label }));

interface DayDraft {
  dayOfWeek: number;
  isEnabled: boolean;
  startTime: string;
  endTime: string;
  breakStart: string;
  breakEnd: string;
}

function toDrafts(hours: WorkingHours[]): DayDraft[] {
  return DAYS.map(({ value }) => {
    const existing = hours.find((entry) => entry.dayOfWeek === value);
    return {
      dayOfWeek: value,
      isEnabled: existing !== undefined,
      startTime: existing?.startTime ?? '09:00',
      endTime: existing?.endTime ?? '17:00',
      breakStart: existing?.breakStart ?? '',
      breakEnd: existing?.breakEnd ?? '',
    };
  });
}

function toPayload(drafts: DayDraft[]): WorkingHours[] {
  return drafts
    .filter((draft) => draft.isEnabled)
    .map((draft) => ({
      dayOfWeek: draft.dayOfWeek,
      startTime: draft.startTime,
      endTime: draft.endTime,
      breakStart: draft.breakStart.trim() === '' ? null : draft.breakStart.trim(),
      breakEnd: draft.breakEnd.trim() === '' ? null : draft.breakEnd.trim(),
    }));
}

/** UC-9: staff weekly working hours and schedule change request submission on 409 conflicts. */
export function StaffSchedulePage(): React.JSX.Element {
  const { account } = useSession();
  const staffId = account?.staffId ?? null;
  const hoursQuery = useQuery({
    queryKey: ['working-hours', staffId],
    queryFn: () => getWorkingHours(staffId ?? 0),
    enabled: staffId !== null,
  });

  if (staffId === null) {
    return (
      <Page title="Working hours">
        <Text c="dimmed">This account is not linked to a staff profile.</Text>
      </Page>
    );
  }

  return (
    <Page
      title="Working hours"
      subtitle="Update your weekly schedule. Changes that affect booked appointments need owner approval."
    >
      {hoursQuery.data !== undefined && (
        <WorkingHoursEditor
          key={JSON.stringify(hoursQuery.data)}
          staffId={staffId}
          initialHours={hoursQuery.data}
        />
      )}
      <ChangeRequestCard staffId={staffId} />
    </Page>
  );
}

function ConflictNotice({ conflicts }: Readonly<{ conflicts: Appointment[] }>): React.JSX.Element {
  return (
    <Alert color="yellow" title="Conflicting appointments">
      <Stack gap={4}>
        <Text size="sm">
          Submit a schedule change request below so the owner can approve and notify customers:
        </Text>
        {conflicts.map((appointment) => (
          <Text key={appointment.appointmentId} size="xs">
            {formatDay(appointment.start)} · {formatTimeRange(appointment.start, appointment.end)} —{' '}
            {appointment.customerName}
          </Text>
        ))}
      </Stack>
    </Alert>
  );
}

function useSaveWorkingHours(staffId: number, onConflict: (conflicts: Appointment[]) => void) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (hours: WorkingHours[]) => setWorkingHours(staffId, hours),
    onSuccess: async () => {
      onConflict([]);
      notifications.show({ title: 'Working hours saved', message: 'Your schedule is up to date.' });
      await queryClient.invalidateQueries({ queryKey: ['working-hours', staffId] });
    },
    onError: (error) => {
      if (error instanceof ApiError && error.status === 409) {
        onConflict(error.problem.conflictingAppointments ?? []);
      }
      notifications.show({ color: 'red', title: 'Could not save hours', message: error.message });
    },
  });
}

function WorkingHoursEditor({
  staffId,
  initialHours,
}: Readonly<{ staffId: number; initialHours: WorkingHours[] }>): React.JSX.Element {
  const [drafts, setDrafts] = useState<DayDraft[]>(() => toDrafts(initialHours));
  const [conflicts, setConflicts] = useState<Appointment[]>([]);
  const saveMutation = useSaveWorkingHours(staffId, setConflicts);

  const updateDay = (dayOfWeek: number, patch: Partial<DayDraft>): void => {
    setDrafts((current) =>
      current.map((draft) => (draft.dayOfWeek === dayOfWeek ? { ...draft, ...patch } : draft)),
    );
  };

  return (
    <Section title="Weekly schedule">
      <Stack gap="sm">
        {conflicts.length > 0 && <ConflictNotice conflicts={conflicts} />}
        <Panel>
          <Stack gap="sm">
            {drafts.map((draft) => (
              <DayRow key={draft.dayOfWeek} draft={draft} onUpdate={updateDay} />
            ))}
            <Group justify="flex-end" pt="xs">
              <Button
                loading={saveMutation.isPending}
                onClick={() => {
                  saveMutation.mutate(toPayload(drafts));
                }}
              >
                Save working hours
              </Button>
            </Group>
          </Stack>
        </Panel>
      </Stack>
    </Section>
  );
}

function DayRow({
  draft,
  onUpdate,
}: Readonly<{
  draft: DayDraft;
  onUpdate: (dayOfWeek: number, patch: Partial<DayDraft>) => void;
}>): React.JSX.Element {
  const label = DAYS.find((entry) => entry.value === draft.dayOfWeek)?.label ?? '';
  return (
    <Group justify="space-between" wrap="wrap" gap="sm">
      <Switch
        w={130}
        label={label}
        checked={draft.isEnabled}
        onChange={(event) => {
          onUpdate(draft.dayOfWeek, { isEnabled: event.currentTarget.checked });
        }}
      />
      {draft.isEnabled && <DayTimeInputs label={label} draft={draft} onUpdate={onUpdate} />}
    </Group>
  );
}

function DayTimeInputs({
  label,
  draft,
  onUpdate,
}: Readonly<{
  label: string;
  draft: DayDraft;
  onUpdate: (dayOfWeek: number, patch: Partial<DayDraft>) => void;
}>): React.JSX.Element {
  const onField = (field: keyof DayDraft) => (event: ChangeEvent<HTMLInputElement>) => {
    onUpdate(draft.dayOfWeek, { [field]: event.currentTarget.value });
  };
  return (
    <Group gap="xs" wrap="wrap">
      <TextInput
        aria-label={`${label} start`}
        w={90}
        value={draft.startTime}
        onChange={onField('startTime')}
      />
      <TextInput
        aria-label={`${label} end`}
        w={90}
        value={draft.endTime}
        onChange={onField('endTime')}
      />
      <TextInput
        aria-label={`${label} break start`}
        placeholder="Break"
        w={90}
        value={draft.breakStart}
        onChange={onField('breakStart')}
      />
      <TextInput
        aria-label={`${label} break end`}
        placeholder="End"
        w={90}
        value={draft.breakEnd}
        onChange={onField('breakEnd')}
      />
    </Group>
  );
}

function useSubmitScheduleRequest(staffId: number) {
  return useMutation({
    mutationFn: (payload: { dayOfWeek: number; newStartTime: string; newEndTime: string }) =>
      createScheduleChangeRequest(staffId, payload),
    onSuccess: (created) => {
      notifications.show({
        title: 'Request submitted',
        message: `Waiting for owner approval (${String(created.conflictingAppointmentCount)} conflicting bookings).`,
      });
    },
    onError: (error) => {
      notifications.show({ color: 'red', title: 'Request not sent', message: error.message });
    },
  });
}

function ChangeRequestCard({ staffId }: Readonly<{ staffId: number }>): React.JSX.Element {
  const [dayOfWeek, setDayOfWeek] = useState('1');
  const [newStartTime, setNewStartTime] = useState('09:00');
  const [newEndTime, setNewEndTime] = useState('12:00');
  const submitMutation = useSubmitScheduleRequest(staffId);

  const onText = (setter: (value: string) => void) => (event: ChangeEvent<HTMLInputElement>) => {
    setter(event.currentTarget.value);
  };

  return (
    <Section title="Request schedule change">
      <Panel>
        <Group align="flex-end" wrap="wrap" gap="sm">
          <Select
            label="Day"
            w={150}
            data={DAY_OPTIONS}
            value={dayOfWeek}
            onChange={(value) => {
              if (value !== null) {
                setDayOfWeek(value);
              }
            }}
          />
          <TextInput
            label="New start"
            w={110}
            value={newStartTime}
            onChange={onText(setNewStartTime)}
          />
          <TextInput label="New end" w={110} value={newEndTime} onChange={onText(setNewEndTime)} />
          <Button
            loading={submitMutation.isPending}
            onClick={() => {
              submitMutation.mutate({ dayOfWeek: Number(dayOfWeek), newStartTime, newEndTime });
            }}
          >
            Submit request
          </Button>
        </Group>
      </Panel>
    </Section>
  );
}
