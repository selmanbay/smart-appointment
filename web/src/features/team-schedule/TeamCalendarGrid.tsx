import {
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
import { ProfilePhoto } from '../../components/profile-photo/ProfilePhoto';

const START_HOUR = 8;
const END_HOUR = 17;
const HOUR_HEIGHT = 96;
const COLUMN_WIDTH = 176;
/** Room for one line of text; a quarter of an hour is exactly this high. */
const SHORTEST_BLOCK = 21;
const HOURS = Array.from({ length: END_HOUR - START_HOUR + 1 }, (_, index) => START_HOUR + index);
const TOTAL_HEIGHT = (END_HOUR - START_HOUR) * HOUR_HEIGHT;

/** One palette colour per service; the same service keeps its colour on every day. */
const SERVICE_COLORS = ['accent', 'gray', 'green', 'orange'];

function colorForService(serviceId: number | undefined): string {
  const index = Math.abs((serviceId ?? 1) - 1) % SERVICE_COLORS.length;
  return SERVICE_COLORS[index] ?? 'accent';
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
    return <Text>No active staff members.</Text>;
  }

  return (
    <Stack gap="lg">
      <ServiceLegend services={services} />
      <ScrollArea type="auto" offsetScrollbars>
        <Box miw={Math.max(680, 64 + staff.length * COLUMN_WIDTH)}>
          <StaffHeaderRow staff={staff} />
          <Group gap={0} align="flex-start" wrap="nowrap" pos="relative">
            <TimeRail />
            {staff.map((member) => (
              <StaffColumn
                key={member.staffId}
                appointments={appointments.filter((entry) => entry.staffId === member.staffId)}
                onSelect={onSelectAppointment}
              />
            ))}
            <PresentTime day={day} />
          </Group>
        </Box>
      </ScrollArea>
    </Stack>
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

function ServiceLegend({
  services,
}: Readonly<{ services: { id: number; name: string }[] }>): React.JSX.Element | null {
  if (services.length === 0) {
    return null;
  }
  return (
    <Group gap="lg">
      {services.map((service) => (
        <Group key={service.id} gap={8} wrap="nowrap">
          <ColorSwatch
            color={`var(--mantine-color-${colorForService(service.id)}-4)`}
            size={12}
            withShadow={false}
          />
          <Text size="sm">{service.name}</Text>
        </Group>
      ))}
    </Group>
  );
}

/** Where the day has got to; only on the day itself. */
function PresentTime({ day }: Readonly<{ day: string }>): React.JSX.Element | null {
  const now = dayjs();
  const minutes = minutesFromDayStart(now.toISOString());
  const isShown = now.isSame(day, 'day') && minutes >= 0 && minutes <= (END_HOUR - START_HOUR) * 60;
  if (!isShown) {
    return null;
  }
  return (
    <Box
      pos="absolute"
      top={(minutes / 60) * HOUR_HEIGHT}
      left={56}
      right={0}
      h={2}
      bg="accent"
      style={{ pointerEvents: 'none' }}
    />
  );
}

function StaffHeaderRow({ staff }: Readonly<{ staff: StaffMember[] }>): React.JSX.Element {
  return (
    <Group
      gap={0}
      wrap="nowrap"
      pb="sm"
      style={{ borderBottom: '1px solid var(--mantine-color-gray-2)' }}
    >
      <Box w={64} />
      {staff.map((member) => (
        <Group
          key={member.staffId}
          flex={1}
          miw={COLUMN_WIDTH}
          px="sm"
          gap="sm"
          wrap="nowrap"
          style={{ borderLeft: '1px solid var(--mantine-color-gray-2)' }}
        >
          <ProfilePhoto photoUrl={member.photoUrl} size={36} />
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
      miw={COLUMN_WIDTH}
      h={TOTAL_HEIGHT}
      pos="relative"
      style={{ borderLeft: '1px solid var(--mantine-color-gray-2)' }}
    >
      {HOURS.slice(0, -1).map((hour, index) => (
        <Box
          key={hour}
          pos="absolute"
          top={index * HOUR_HEIGHT}
          left={0}
          right={0}
          h={HOUR_HEIGHT}
          style={{ borderBottom: '1px solid var(--mantine-color-gray-1)' }}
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
  const topPx = (startMinutes / 60) * HOUR_HEIGHT + 2;
  const heightPx = Math.max(SHORTEST_BLOCK, ((endMinutes - startMinutes) / 60) * HOUR_HEIGHT - 3);
  return { topPx, heightPx, isCompact: heightPx < 54 };
}

/** The service's colour on the left; a gap in the panel's colour keeps overlapping blocks apart. */
function blockOutline(color: string): React.CSSProperties {
  return {
    borderLeft: `4px solid var(--mantine-color-${color}-5)`,
    boxShadow: '0 0 0 2px var(--mantine-color-body)',
    overflow: 'hidden',
  };
}

function AppointmentBlock({
  appointment,
  onSelect,
}: Readonly<{
  appointment: Appointment;
  onSelect: (appointment: Appointment) => void;
}>): React.JSX.Element {
  const { topPx, heightPx, isCompact } = blockGeometry(appointment);
  const color = colorForService(appointment.serviceId);

  return (
    <UnstyledButton
      variant="block"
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
        py={isCompact ? 2 : 4}
        bg={`${color}.1`}
        radius="xs"
        style={blockOutline(color)}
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
