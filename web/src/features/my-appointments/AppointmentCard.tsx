import { Button, Group, Paper, SimpleGrid, Stack, Text, Title } from '@mantine/core';
import type { ReactNode } from 'react';
import type { Appointment } from '../../api/types';
import { formatDay, formatTimeRange } from '../../components/format';
import { LabeledValue } from '../../components/LabeledValue';
import { ProfilePhoto } from '../../components/profile-photo/ProfilePhoto';
import { StatusBadge } from '../../components/StatusBadge';
import { formatWait } from '../../components/wait/formatWait';

interface AppointmentCardProps {
  appointment: Appointment;
  isRescheduling: boolean;
  rescheduleContent: ReactNode;
  onReschedule: () => void;
  onCancel: () => void;
}

/** An appointment still ahead, every fact with its name. */
export function AppointmentCard({
  appointment,
  isRescheduling,
  rescheduleContent,
  onReschedule,
  onCancel,
}: Readonly<AppointmentCardProps>): React.JSX.Element {
  const canModify = appointment.status === 'BOOKED' && (appointment.canCancel ?? true);
  return (
    <Stack gap="sm">
      <Paper withBorder p={{ base: 'md', sm: 'xl' }}>
        <Stack gap="lg">
          <AppointmentFacts appointment={appointment} />
          {canModify && !isRescheduling && (
            <Group gap="sm">
              <Button variant="default" onClick={onReschedule}>
                Reschedule
              </Button>
              <Button variant="subtle" color="red" onClick={onCancel}>
                Cancel
              </Button>
            </Group>
          )}
        </Stack>
      </Paper>
      {isRescheduling && rescheduleContent}
    </Stack>
  );
}

function AppointmentFacts({
  appointment,
}: Readonly<{ appointment: Appointment }>): React.JSX.Element {
  const { serviceName, staffName, staffPhotoUrl, start, end, status } = appointment;
  return (
    <>
      <Group justify="space-between" gap="sm">
        <Title order={2}>{serviceName}</Title>
        <StatusBadge status={status} />
      </Group>
      <SimpleGrid cols={{ base: 2, sm: 3 }} spacing="md">
        <LabeledValue label="Date" value={formatDay(start)} />
        <LabeledValue label="Time" value={formatTimeRange(start, end)} />
        <LabeledValue label="Estimated wait" value={formatWait(appointment.estimatedWaitMinutes)} />
      </SimpleGrid>
      <Group gap="md" wrap="nowrap">
        <ProfilePhoto photoUrl={staffPhotoUrl} />
        <Stack gap={0}>
          <Text size="sm" c="dimmed" lh={1.4}>
            Staff
          </Text>
          <Text fw={600} lh={1.35}>
            {staffName}
          </Text>
        </Stack>
      </Group>
    </>
  );
}
