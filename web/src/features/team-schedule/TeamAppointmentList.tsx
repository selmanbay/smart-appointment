import { Box, Collapse, Group, Stack, Text, Title, UnstyledButton } from '@mantine/core';
import { IconChevronDown, IconChevronUp } from '@tabler/icons-react';
import dayjs from 'dayjs';
import { useState } from 'react';
import type { Appointment } from '../../api/types';
import { formatMinutes, formatTime } from '../../components/format';
import { LeadingFigure } from '../../components/LeadingFigure';
import { Rows } from '../../components/layout/Rows';
import { StatusBadge } from '../../components/StatusBadge';

interface TeamAppointmentListProps {
  appointments: Appointment[];
  onSelect: (appointment: Appointment) => void;
}

function groupByDay(appointments: Appointment[]): [string, Appointment[]][] {
  const appointmentsByDay = new Map<string, Appointment[]>();
  for (const appointment of appointments) {
    const day = dayjs(appointment.start).format('YYYY-MM-DD');
    appointmentsByDay.set(day, [...(appointmentsByDay.get(day) ?? []), appointment]);
  }
  return Array.from(appointmentsByDay);
}

/** UC-14: several days one after the other, the first one open; a row opens the appointment. */
export function TeamAppointmentList({
  appointments,
  onSelect,
}: Readonly<TeamAppointmentListProps>): React.JSX.Element {
  if (appointments.length === 0) {
    return <Text>No appointments in this period.</Text>;
  }
  return (
    <Rows>
      {groupByDay(appointments).map(([day, dayAppointments], index) => (
        <DaySection
          key={day}
          day={day}
          appointments={dayAppointments}
          isInitiallyOpen={index === 0}
          onSelect={onSelect}
        />
      ))}
    </Rows>
  );
}

interface DaySectionProps extends TeamAppointmentListProps {
  day: string;
  isInitiallyOpen: boolean;
}

/** One day of the period; it folds, because a busy week is several hundred appointments. */
function DaySection({
  day,
  appointments,
  isInitiallyOpen,
  onSelect,
}: Readonly<DaySectionProps>): React.JSX.Element {
  const [isOpen, setIsOpen] = useState(isInitiallyOpen);
  const count = appointments.length;
  return (
    <Box>
      <UnstyledButton
        variant="row"
        display="block"
        w="100%"
        mih={44}
        aria-expanded={isOpen}
        onClick={() => {
          setIsOpen(!isOpen);
        }}
      >
        <Group justify="space-between" wrap="nowrap">
          <Stack gap={2}>
            <Title order={2}>{dayjs(day).format('dddd D MMMM')}</Title>
            <Text c="dimmed">
              {count === 1 ? '1 appointment' : `${String(count)} appointments`}
            </Text>
          </Stack>
          {isOpen ? <IconChevronUp size={20} /> : <IconChevronDown size={20} />}
        </Group>
      </UnstyledButton>
      <Collapse expanded={isOpen}>
        <Box pt="sm">
          {appointments.map((appointment) => (
            <TeamAppointmentRow
              key={appointment.appointmentId}
              appointment={appointment}
              onSelect={() => {
                onSelect(appointment);
              }}
            />
          ))}
        </Box>
      </Collapse>
    </Box>
  );
}

function TeamAppointmentRow({
  appointment,
  onSelect,
}: Readonly<{ appointment: Appointment; onSelect: () => void }>): React.JSX.Element {
  const durationMinutes = dayjs(appointment.end).diff(dayjs(appointment.start), 'minute');
  return (
    <UnstyledButton
      variant="row"
      display="block"
      w="100%"
      px={{ base: 0, sm: 16 }}
      py="sm"
      onClick={onSelect}
    >
      <Group justify="space-between" wrap="nowrap" gap="md">
        <Group gap="lg" wrap="nowrap" miw={0}>
          <LeadingFigure
            value={formatTime(appointment.start)}
            unit={formatMinutes(durationMinutes)}
          />
          <Stack gap={2} miw={0}>
            <Text fw={600} truncate>
              {appointment.customerName}
            </Text>
            <Text size="sm" c="dimmed">
              {appointment.serviceName} with {appointment.staffName}
            </Text>
          </Stack>
        </Group>
        {appointment.status !== 'BOOKED' && <StatusBadge status={appointment.status} />}
      </Group>
    </UnstyledButton>
  );
}
