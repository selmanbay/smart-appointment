import {
  Avatar,
  Box,
  ColorSwatch,
  Group,
  Paper,
  ScrollArea,
  Stack,
  Text,
  UnstyledButton,
} from '@mantine/core';
import dayjs from 'dayjs';
import type { Appointment, StaffMember } from '../../api/types';
import { formatTimeRange } from '../../components/format';
import { Panel } from '../../components/layout/Panel';

const START_HOUR = 8;
const END_HOUR = 17;
const HOUR_HEIGHT = 76;
const HOURS = Array.from({ length: END_HOUR - START_HOUR + 1 }, (_, index) => START_HOUR + index);
const TOTAL_HEIGHT = (END_HOUR - START_HOUR) * HOUR_HEIGHT;

interface ServiceTone {
  bg: string;
  border: string;
  dot: string;
}

const DEFAULT_TONE: ServiceTone = { bg: '#eef0f6', border: '#4a5568', dot: '#4a5568' };

const SERVICE_TONES: ServiceTone[] = [
  DEFAULT_TONE,
  { bg: '#ebf3ee', border: '#2f6b4f', dot: '#2f6b4f' },
  { bg: '#f6f1e7', border: '#8c6b32', dot: '#8c6b32' },
  { bg: '#f3edf5', border: '#6b4c7a', dot: '#6b4c7a' },
];

function toneForService(serviceId: number | undefined): ServiceTone {
  const index = Math.abs((serviceId ?? 1) - 1) % SERVICE_TONES.length;
  return SERVICE_TONES[index] ?? DEFAULT_TONE;
}

function initialsOf(fullName: string): string {
  return fullName
    .split(' ')
    .filter((part) => part.length > 0)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? '')
    .join('');
}

function minutesFromDayStart(iso: string): number {
  const time = dayjs(iso);
  return (time.hour() - START_HOUR) * 60 + time.minute();
}

interface TeamCalendarGridProps {
  day: string;
  staff: StaffMember[];
  appointments: Appointment[];
  onSelectAppointment: (appointment: Appointment) => void;
}

/** Prototype-style multi-staff daily calendar chart (Figure 4, UC-14). */
export function TeamCalendarGrid({
  day,
  staff,
  appointments,
  onSelectAppointment,
}: Readonly<TeamCalendarGridProps>): React.JSX.Element {
  const services = uniqueServices(appointments);

  if (staff.length === 0) {
    return (
      <Panel>
        <Text c="dimmed">No active staff members to display.</Text>
      </Panel>
    );
  }

  return (
    <Panel>
      <Stack gap="md">
        <CalendarHeader day={day} services={services} />
        <ScrollArea type="auto" offsetScrollbars>
          <Box miw={Math.max(680, 64 + staff.length * 220)}>
            <StaffHeaderRow staff={staff} />
            <Group gap={0} align="flex-start" wrap="nowrap">
              <TimeRail />
              {staff.map((member) => (
                <StaffColumn
                  key={member.staffId}
                  appointments={appointments.filter((entry) => entry.staffId === member.staffId)}
                  onSelect={onSelectAppointment}
                />
              ))}
            </Group>
          </Box>
        </ScrollArea>
      </Stack>
    </Panel>
  );
}

function uniqueServices(appointments: Appointment[]): { id: number; name: string }[] {
  const seen = new Map<number, string>();
  for (const appointment of appointments) {
    const id = appointment.serviceId ?? 1;
    if (!seen.has(id)) {
      seen.set(id, appointment.serviceName);
    }
  }
  return Array.from(seen.entries()).map(([id, name]) => ({ id, name }));
}

function CalendarHeader({
  day,
  services,
}: Readonly<{ day: string; services: { id: number; name: string }[] }>): React.JSX.Element {
  return (
    <Group justify="space-between" align="center" wrap="wrap" gap="sm">
      <Stack gap={2}>
        <Text fw={600} size="md">
          {dayjs(day).format('dddd')}
        </Text>
        <Text size="xs" c="dimmed">
          {dayjs(day).format('D MMM YYYY')} · Staff availability and appointments
        </Text>
      </Stack>
      {services.length > 0 && (
        <Group gap="md" wrap="wrap">
          {services.map((service) => (
            <Group key={service.id} gap={6} wrap="nowrap">
              <ColorSwatch color={toneForService(service.id).dot} size={10} withShadow={false} />
              <Text size="xs" c="dimmed">
                {service.name}
              </Text>
            </Group>
          ))}
        </Group>
      )}
    </Group>
  );
}

function StaffHeaderRow({ staff }: Readonly<{ staff: StaffMember[] }>): React.JSX.Element {
  return (
    <Group gap={0} wrap="nowrap" pb="sm" style={{ borderBottom: '1px solid #e4e6e8' }}>
      <Box w={64} px="xs">
        <Text size="xs" c="dimmed">
          Local
        </Text>
      </Box>
      {staff.map((member) => (
        <Group
          key={member.staffId}
          flex={1}
          miw={200}
          px="sm"
          gap="sm"
          wrap="nowrap"
          style={{ borderLeft: '1px solid #e4e6e8' }}
        >
          <Avatar size="sm" radius="xl" color="dark">
            {initialsOf(member.fullName)}
          </Avatar>
          <Stack gap={0}>
            <Text size="sm" fw={600} lh={1.2}>
              {member.fullName}
            </Text>
            <Text size="xs" c="dimmed" lh={1.2}>
              {member.title ?? 'Staff'}
            </Text>
          </Stack>
        </Group>
      ))}
    </Group>
  );
}

function TimeRail(): React.JSX.Element {
  return (
    <Box w={64} h={TOTAL_HEIGHT} pos="relative">
      {HOURS.slice(0, -1).map((hour, index) => (
        <Box key={hour} pos="absolute" top={index * HOUR_HEIGHT} left={0} right={0} px="xs" pt={4}>
          <Text size="xs" c="dimmed">
            {`${String(hour).padStart(2, '0')}:00`}
          </Text>
        </Box>
      ))}
    </Box>
  );
}

function StaffColumn({
  appointments,
  onSelect,
}: Readonly<{
  appointments: Appointment[];
  onSelect: (appointment: Appointment) => void;
}>): React.JSX.Element {
  return (
    <Box
      flex={1}
      miw={200}
      h={TOTAL_HEIGHT}
      pos="relative"
      style={{ borderLeft: '1px solid #e4e6e8' }}
    >
      {HOURS.slice(0, -1).map((hour, index) => (
        <Box
          key={hour}
          pos="absolute"
          top={index * HOUR_HEIGHT}
          left={0}
          right={0}
          h={HOUR_HEIGHT}
          style={{ borderBottom: '1px solid #f0f1f3' }}
        />
      ))}
      {appointments.map((appointment) => (
        <AppointmentBlock
          key={appointment.appointmentId}
          appointment={appointment}
          onSelect={onSelect}
        />
      ))}
    </Box>
  );
}

function blockGeometry(appointment: Appointment) {
  const startMinutes = Math.max(0, minutesFromDayStart(appointment.start));
  const endMinutes = Math.min((END_HOUR - START_HOUR) * 60, minutesFromDayStart(appointment.end));
  const durationMinutes = Math.max(20, endMinutes - startMinutes);
  const topPx = (startMinutes / 60) * HOUR_HEIGHT + 2;
  const heightPx = Math.max(34, (durationMinutes / 60) * HOUR_HEIGHT - 4);
  return { topPx, heightPx, isCompact: heightPx < 54 };
}

function AppointmentBlock({
  appointment,
  onSelect,
}: Readonly<{
  appointment: Appointment;
  onSelect: (appointment: Appointment) => void;
}>): React.JSX.Element {
  const { topPx, heightPx, isCompact } = blockGeometry(appointment);
  const tone = toneForService(appointment.serviceId);

  return (
    <UnstyledButton
      pos="absolute"
      top={topPx}
      left={6}
      right={6}
      h={heightPx}
      onClick={() => {
        onSelect(appointment);
      }}
    >
      <Paper
        h="100%"
        px="xs"
        py={4}
        bg={tone.bg}
        radius="sm"
        style={{ borderLeft: `3px solid ${tone.border}`, overflow: 'hidden' }}
      >
        <Stack gap={0}>
          {!isCompact && (
            <Text size="xs" c="dimmed" lh={1.2}>
              {formatTimeRange(appointment.start, appointment.end)}
            </Text>
          )}
          <Text size="xs" fw={600} lh={1.25} truncate>
            {appointment.customerName}
          </Text>
          {!isCompact && (
            <Text size="xs" c="dimmed" lh={1.2} truncate>
              {appointment.serviceName}
            </Text>
          )}
        </Stack>
      </Paper>
    </UnstyledButton>
  );
}
