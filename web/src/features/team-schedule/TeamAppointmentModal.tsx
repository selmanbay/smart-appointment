import { Button, Divider, Group, Modal, Stack, Text } from '@mantine/core';
import type { ReactNode } from 'react';
import type { Appointment } from '../../api/types';
import { formatDay, formatTimeRange } from '../../components/format';
import { ProfilePhoto } from '../../components/profile-photo/ProfilePhoto';
import { StatusBadge } from '../../components/StatusBadge';

interface TeamAppointmentModalProps {
  appointment: Appointment | null;
  onClose: () => void;
  onCancel: (appointment: Appointment) => void;
}

/** Detail and owner cancellation modal opened when clicking an appointment block on the calendar. */
export function TeamAppointmentModal({
  appointment,
  onClose,
  onCancel,
}: Readonly<TeamAppointmentModalProps>): React.JSX.Element {
  return (
    <Modal
      opened={appointment !== null}
      onClose={onClose}
      title={appointment?.serviceName ?? 'Appointment'}
      centered
    >
      {appointment !== null && (
        <Stack gap="md">
          <Group justify="space-between" align="center">
            <Text fw={600}>
              {formatDay(appointment.start)}, {formatTimeRange(appointment.start, appointment.end)}
            </Text>
            <StatusBadge status={appointment.status} />
          </Group>
          <Divider />
          <AppointmentFacts appointment={appointment} />
          <Group justify="flex-end" pt="xs">
            <Button variant="default" onClick={onClose}>
              Close
            </Button>
            {appointment.status === 'BOOKED' && (
              <Button
                color="red"
                onClick={() => {
                  onCancel(appointment);
                }}
              >
                Cancel appointment
              </Button>
            )}
          </Group>
        </Stack>
      )}
    </Modal>
  );
}

function AppointmentFacts({
  appointment,
}: Readonly<{ appointment: Appointment }>): React.JSX.Element {
  return (
    <Stack gap={6}>
      <Row label="Customer" value={appointment.customerName} />
      <Row
        label="Staff"
        value={appointment.staffName}
        picture={<ProfilePhoto photoUrl={appointment.staffPhotoUrl} size={32} />}
      />
      <Row label="Service" value={appointment.serviceName} />
    </Stack>
  );
}

function Row({
  label,
  value,
  picture,
}: Readonly<{ label: string; value: string; picture?: ReactNode }>): React.JSX.Element {
  return (
    <Group justify="space-between" gap="sm">
      <Text size="sm" c="dimmed">
        {label}
      </Text>
      <Group gap="xs">
        {picture}
        <Text size="sm" fw={500}>
          {value}
        </Text>
      </Group>
    </Group>
  );
}
