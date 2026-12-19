import { Button, Divider, Group, Modal, Stack, Text } from '@mantine/core';
import type { Appointment } from '../../api/types';
import { formatDay, formatTimeRange } from '../../components/format';
import { StatusBadge } from '../../components/StatusBadge';

interface TeamAppointmentModalProps {
  appointment: Appointment | null;
  isCancelling: boolean;
  onClose: () => void;
  onCancel: (appointmentId: number) => void;
}

/** Detail and owner cancellation modal opened when clicking an appointment block on the calendar. */
export function TeamAppointmentModal({
  appointment,
  isCancelling,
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
              {formatDay(appointment.start)} · {formatTimeRange(appointment.start, appointment.end)}
            </Text>
            <StatusBadge status={appointment.status} />
          </Group>
          <Divider />
          <Stack gap={6}>
            <Row label="Customer" value={appointment.customerName} />
            <Row label="Staff" value={appointment.staffName} />
            <Row label="Service" value={appointment.serviceName} />
          </Stack>
          <Group justify="flex-end" pt="xs">
            <Button variant="default" onClick={onClose}>
              Close
            </Button>
            {appointment.status === 'BOOKED' && (
              <Button
                color="red"
                loading={isCancelling}
                onClick={() => {
                  onCancel(appointment.appointmentId);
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

function Row({ label, value }: Readonly<{ label: string; value: string }>): React.JSX.Element {
  return (
    <Group justify="space-between" gap="sm">
      <Text size="sm" c="dimmed">
        {label}
      </Text>
      <Text size="sm" fw={500}>
        {value}
      </Text>
    </Group>
  );
}
