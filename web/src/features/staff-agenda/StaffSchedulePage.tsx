import {
  Alert,
  Button,
  Divider,
  Group,
  SimpleGrid,
  Stack,
  Switch,
  Text,
  TextInput,
} from '@mantine/core';
import { notifications } from '@mantine/notifications';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState, type ChangeEvent } from 'react';
import { ApiError } from '../../api/httpClient';
import { getWorkingHours, setWorkingHours } from '../../api/scheduleApi';
import type { Appointment, WorkingHours } from '../../api/types';
import { formatDay, formatTimeRange } from '../../components/format';
import { Page } from '../../components/layout/Page';
import { Panel } from '../../components/layout/Panel';
import { Section } from '../../components/layout/Section';
import { useSession } from '../../components/session/SessionContext';
import { ScheduleChangeRequestCard } from './ScheduleChangeRequestCard';

const DAYS = [
  { value: 1, label: 'Monday' },
  { value: 2, label: 'Tuesday' },
  { value: 3, label: 'Wednesday' },
  { value: 4, label: 'Thursday' },
  { value: 5, label: 'Friday' },
  { value: 6, label: 'Saturday' },
  { value: 7, label: 'Sunday' },
];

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
      <ScheduleChangeRequestCard staffId={staffId} />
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
          <Stack gap="md">
            {drafts.map((draft, index) => (
              <Stack key={draft.dayOfWeek} gap="md">
                {index > 0 && <Divider />}
                <DayRow draft={draft} onUpdate={updateDay} />
              </Stack>
            ))}
            <Divider />
            <Group justify="flex-end">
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
    <Group justify="space-between" align="center" wrap="wrap" gap="md">
      <Switch
        w={140}
        label={label}
        checked={draft.isEnabled}
        onChange={(event) => {
          onUpdate(draft.dayOfWeek, { isEnabled: event.currentTarget.checked });
        }}
      />
      {draft.isEnabled ? (
        <DayTimeInputs label={label} draft={draft} onUpdate={onUpdate} />
      ) : (
        <Text size="sm" c="dimmed">
          Day off
        </Text>
      )}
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
    const value = event.currentTarget.value;
    onUpdate(draft.dayOfWeek, { [field]: value });
  };
  return (
    <SimpleGrid cols={{ base: 2, sm: 4 }} spacing="sm" flex={1} maw={520}>
      <TextInput
        label="Start"
        aria-label={`${label} start`}
        size="sm"
        placeholder="09:00"
        value={draft.startTime}
        onChange={onField('startTime')}
      />
      <TextInput
        label="End"
        aria-label={`${label} end`}
        size="sm"
        placeholder="17:00"
        value={draft.endTime}
        onChange={onField('endTime')}
      />
      <TextInput
        label="Break start"
        aria-label={`${label} break start`}
        size="sm"
        placeholder="12:00"
        value={draft.breakStart}
        onChange={onField('breakStart')}
      />
      <TextInput
        label="Break end"
        aria-label={`${label} break end`}
        size="sm"
        placeholder="13:00"
        value={draft.breakEnd}
        onChange={onField('breakEnd')}
      />
    </SimpleGrid>
  );
}
