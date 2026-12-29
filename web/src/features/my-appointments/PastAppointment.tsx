import { Button, Group, Stack, Text } from '@mantine/core';
import dayjs from 'dayjs';
import type { Appointment } from '../../api/types';
import { formatTimeRange } from '../../components/format';
import { LeadingFigure } from '../../components/LeadingFigure';
import { ProfilePhoto } from '../../components/profile-photo/ProfilePhoto';
import { StatusBadge } from '../../components/StatusBadge';

interface PastAppointmentProps {
  appointment: Appointment;
  onRate: () => void;
}

/** One earlier appointment; a completed one can be rated once (UC-7). */
export function PastAppointment({
  appointment,
  onRate,
}: Readonly<PastAppointmentProps>): React.JSX.Element {
  return (
    <Group justify="space-between" gap="md" wrap="nowrap">
      <Group gap="md" wrap="nowrap" miw={0}>
        <LeadingFigure
          value={dayjs(appointment.start).format('D')}
          unit={dayjs(appointment.start).format('MMM ddd')}
        />
        <ProfilePhoto photoUrl={appointment.staffPhotoUrl} size={40} />
        <Stack gap={2} miw={0}>
          <Text fw={600}>{appointment.serviceName}</Text>
          <Text size="sm" c="dimmed">
            {formatTimeRange(appointment.start, appointment.end)} with {appointment.staffName}
          </Text>
        </Stack>
      </Group>
      <PastOutcome appointment={appointment} onRate={onRate} />
    </Group>
  );
}

/** A visit that took place needs no label; what is left to do or went wrong does. */
function PastOutcome({ appointment, onRate }: Readonly<PastAppointmentProps>): React.JSX.Element {
  if (appointment.status !== 'COMPLETED') {
    return <StatusBadge status={appointment.status} />;
  }
  if (appointment.hasFeedback) {
    return (
      <Text size="sm" c="dimmed" flex="none">
        Rated
      </Text>
    );
  }
  return (
    <Button variant="default" flex="none" aria-label="Rate appointment" onClick={onRate}>
      Rate
    </Button>
  );
}
