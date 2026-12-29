import { Group, Stack, Text } from '@mantine/core';
import dayjs from 'dayjs';
import { Fragment } from 'react';
import type { Appointment } from '../../api/types';
import { formatDuration, formatTime } from '../../components/format';
import { LabeledValue } from '../../components/LabeledValue';
import { StatusBadge } from '../../components/StatusBadge';
import { DayTimeline, TimelineGap, TimelineStop } from '../../components/timeline/DayTimeline';
import { formatWait } from '../../components/wait/formatWait';
import { isStillOpen, isStillWaiting } from './waitingCustomers';

/** Shorter pauses are part of the buffer between two appointments. */
const MIN_GAP_MINUTES = 15;

interface AgendaListProps {
  appointments: Appointment[];
  selectedId: number | null;
  onSelect: (appointmentId: number) => void;
}

function findGapMinutes(previous: Appointment | undefined, next: Appointment): number {
  const gapMinutes =
    previous === undefined ? 0 : dayjs(next.start).diff(dayjs(previous.end), 'minute');
  return gapMinutes >= MIN_GAP_MINUTES ? gapMinutes : 0;
}

/** The day's appointments with their waits, and the free time between them. */
export function AgendaList({
  appointments,
  selectedId,
  onSelect,
}: Readonly<AgendaListProps>): React.JSX.Element {
  return (
    <DayTimeline>
      {appointments.map((appointment, index) => {
        const isPassed = !isStillOpen(appointment);
        const gapMinutes = findGapMinutes(appointments[index - 1], appointment);
        return (
          <Fragment key={appointment.appointmentId}>
            {gapMinutes > 0 && (
              <TimelineGap isPassed={isPassed}>{formatDuration(gapMinutes)} free</TimelineGap>
            )}
            <TimelineStop
              time={formatTime(appointment.start)}
              isPassed={isPassed}
              isSelected={appointment.appointmentId === selectedId}
              onSelect={() => {
                onSelect(appointment.appointmentId);
              }}
            >
              <AgendaEntry appointment={appointment} />
            </TimelineStop>
          </Fragment>
        );
      })}
    </DayTimeline>
  );
}

function AgendaEntry({ appointment }: Readonly<{ appointment: Appointment }>): React.JSX.Element {
  const { estimatedWaitMinutes, status } = appointment;
  const hasWait = isStillWaiting(appointment) && estimatedWaitMinutes !== null;
  return (
    <Group justify="space-between" wrap="nowrap" gap="sm">
      <Stack gap={2} miw={0}>
        <Group gap="xs">
          <Text fw={600}>{appointment.customerName}</Text>
          {hasWait && status === 'CHECKED_IN' && <StatusBadge status="CHECKED_IN" />}
        </Group>
        <Text size="sm" c="dimmed" truncate>
          {appointment.serviceName}
        </Text>
      </Stack>
      {hasWait ? (
        <LabeledValue label="Estimated wait" value={formatWait(estimatedWaitMinutes)} />
      ) : (
        <StatusBadge status={status} />
      )}
    </Group>
  );
}
