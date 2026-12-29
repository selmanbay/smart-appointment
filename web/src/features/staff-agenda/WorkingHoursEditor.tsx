import { Alert, Box, Button, Grid, Group, Stack, Text } from '@mantine/core';
import { notifications } from '@mantine/notifications';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { ApiError } from '../../api/httpClient';
import { setWorkingHours } from '../../api/scheduleApi';
import type { Appointment, WorkingHours } from '../../api/types';
import { formatDay, formatTimeRange } from '../../components/format';
import { Rows } from '../../components/layout/Rows';
import { HourScale } from '../../components/timeline/HourTrack';
import { WorkingDayRow } from './WorkingDayRow';
import { isDraftValid, toDrafts, toWorkingHours, type WorkingDayDraft } from './workingDayDraft';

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

interface WorkingHoursEditorProps {
  staffId: number;
  initialHours: WorkingHours[];
}

/** UC-9: the week as seven bars on one scale; changes count once they are saved. */
export function WorkingHoursEditor({
  staffId,
  initialHours,
}: Readonly<WorkingHoursEditorProps>): React.JSX.Element {
  const [savedDrafts] = useState(() => toDrafts(initialHours));
  const [drafts, setDrafts] = useState(savedDrafts);
  const [conflicts, setConflicts] = useState<Appointment[]>([]);
  const saveMutation = useSaveWorkingHours(staffId, setConflicts);
  const isChanged = JSON.stringify(drafts) !== JSON.stringify(savedDrafts);

  const updateDay = (dayOfWeek: number, patch: Partial<WorkingDayDraft>): void => {
    setDrafts((current) =>
      current.map((draft) => (draft.dayOfWeek === dayOfWeek ? { ...draft, ...patch } : draft)),
    );
  };

  return (
    <Stack gap="xl">
      {conflicts.length > 0 && <ConflictNotice conflicts={conflicts} />}
      <WorkingWeek drafts={drafts} onUpdate={updateDay} />
      <Group justify="flex-end">
        <Button
          size="md"
          disabled={!isChanged || !drafts.every(isDraftValid)}
          loading={saveMutation.isPending}
          onClick={() => {
            saveMutation.mutate(toWorkingHours(drafts));
          }}
        >
          Save working hours
        </Button>
      </Group>
    </Stack>
  );
}

function WorkingWeek({
  drafts,
  onUpdate,
}: Readonly<{
  drafts: WorkingDayDraft[];
  onUpdate: (dayOfWeek: number, patch: Partial<WorkingDayDraft>) => void;
}>): React.JSX.Element {
  const [openDay, setOpenDay] = useState<number | null>(null);
  return (
    <Box>
      <Grid visibleFrom="sm" gap={24}>
        <Grid.Col span={9} offset={3}>
          <HourScale />
        </Grid.Col>
      </Grid>
      <Rows isCompact>
        {drafts.map((draft) => (
          <WorkingDayRow
            key={draft.dayOfWeek}
            draft={draft}
            isOpen={openDay === draft.dayOfWeek}
            onToggleOpen={() => {
              setOpenDay((current) => (current === draft.dayOfWeek ? null : draft.dayOfWeek));
            }}
            onUpdate={(patch) => {
              onUpdate(draft.dayOfWeek, patch);
            }}
          />
        ))}
      </Rows>
    </Box>
  );
}

function ConflictNotice({ conflicts }: Readonly<{ conflicts: Appointment[] }>): React.JSX.Element {
  return (
    <Alert color="yellow" title="Conflicting appointments">
      <Stack gap={4}>
        <Text size="sm">Send a change request below so the owner can approve it:</Text>
        {conflicts.map((appointment) => (
          <Text key={appointment.appointmentId} size="sm">
            {formatDay(appointment.start)}, {formatTimeRange(appointment.start, appointment.end)}:{' '}
            {appointment.customerName}
          </Text>
        ))}
      </Stack>
    </Alert>
  );
}
