import { Button, Group, Stack, Text, Title } from '@mantine/core';
import { canMoveTo } from '../../api/statusTransitions';
import type { Appointment, AppointmentStatus } from '../../api/types';
import { formatTimeRange } from '../../components/format';
import { LabeledValue } from '../../components/LabeledValue';
import { Spotlight } from '../../components/layout/Spotlight';
import { StatusBadge } from '../../components/StatusBadge';
import { formatWait } from '../../components/wait/formatWait';
import { isStillWaiting } from './waitingCustomers';

/** The order a visit goes through; the first allowed one is the button that matters now. */
const NEXT_STEPS: { status: AppointmentStatus; label: string }[] = [
  { status: 'CHECKED_IN', label: 'Check in' },
  { status: 'IN_SERVICE', label: 'Start service' },
  { status: 'COMPLETED', label: 'Complete' },
];

interface AppointmentDetailProps {
  appointment: Appointment;
  isSaving: boolean;
  onChangeStatus: (status: AppointmentStatus) => void;
}

/** UC-8: record check-in, start, completion or no-show. Only transitions allowed by SRS 2.5 are offered. */
export function AppointmentDetail({
  appointment,
  isSaving,
  onChangeStatus,
}: Readonly<AppointmentDetailProps>): React.JSX.Element {
  return (
    <Spotlight>
      <Stack gap="xl">
        <Stack gap={6}>
          <Group justify="space-between" gap="sm">
            <Text c="dimmed">{formatTimeRange(appointment.start, appointment.end)}</Text>
            <StatusBadge status={appointment.status} />
          </Group>
          <Title order={2} fz={{ base: 26, sm: 30 }} lh={1.15}>
            {appointment.customerName}
          </Title>
          <Text>{appointment.serviceName}</Text>
        </Stack>
        {isStillWaiting(appointment) && (
          <LabeledValue
            label="Estimated wait"
            value={formatWait(appointment.estimatedWaitMinutes)}
            size="lg"
          />
        )}
        <StatusButtons
          status={appointment.status}
          isSaving={isSaving}
          onChangeStatus={onChangeStatus}
        />
      </Stack>
    </Spotlight>
  );
}

function StatusButtons({
  status,
  isSaving,
  onChangeStatus,
}: Readonly<{
  status: AppointmentStatus;
  isSaving: boolean;
  onChangeStatus: (status: AppointmentStatus) => void;
}>): React.JSX.Element | null {
  const nextStep = NEXT_STEPS.find((step) => canMoveTo(status, step.status));
  if (nextStep === undefined) {
    return null;
  }
  return (
    <Group gap="sm">
      <Button
        size="lg"
        flex={1}
        disabled={isSaving}
        onClick={() => {
          onChangeStatus(nextStep.status);
        }}
      >
        {nextStep.label}
      </Button>
      {canMoveTo(status, 'NO_SHOW') && (
        <Button
          size="lg"
          variant="default"
          disabled={isSaving}
          onClick={() => {
            onChangeStatus('NO_SHOW');
          }}
        >
          Mark no-show
        </Button>
      )}
    </Group>
  );
}
