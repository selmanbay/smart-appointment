import { Button, Divider, Group, Loader, Modal, Stack, Text } from '@mantine/core';
import { useQuery } from '@tanstack/react-query';
import { getAppointmentRule } from '../../api/catalogApi';
import type { AppointmentRule, Service } from '../../api/types';

interface ServiceInfoModalProps {
  service: Service | null;
  onClose: () => void;
  onSelect: (serviceId: number) => void;
}

/** Displays service details, learned duration and booking rules without cluttering the card. */
export function ServiceInfoModal({
  service,
  onClose,
  onSelect,
}: Readonly<ServiceInfoModalProps>): React.JSX.Element {
  const ruleQuery = useQuery({
    queryKey: ['service-rule', service?.serviceId],
    queryFn: () => getAppointmentRule(service?.serviceId ?? 0),
    enabled: service !== null,
  });

  return (
    <Modal
      opened={service !== null}
      onClose={onClose}
      title={service?.name ?? 'Service details'}
      centered
    >
      {service !== null && (
        <Stack gap="md">
          {service.description !== '' && <Text size="sm">{service.description}</Text>}
          <ServiceTimingRows service={service} />
          <Divider />
          <RuleDetails isLoading={ruleQuery.isLoading} rule={ruleQuery.data ?? null} />
          <Group justify="flex-end" pt="xs">
            <Button variant="default" onClick={onClose}>
              Close
            </Button>
            <Button
              onClick={() => {
                onSelect(service.serviceId);
                onClose();
              }}
            >
              Choose this service
            </Button>
          </Group>
        </Stack>
      )}
    </Modal>
  );
}

function ServiceTimingRows({ service }: Readonly<{ service: Service }>): React.JSX.Element {
  const learned =
    service.learnedDurationMinutes !== undefined && service.learnedDurationMinutes !== null
      ? `${service.learnedDurationMinutes.toFixed(1)} min (from completed visits)`
      : 'Not enough completed visits yet';
  return (
    <Stack gap={6}>
      <InfoRow label="Standard duration" value={`${String(service.durationMinutes)} min`} />
      <InfoRow label="Typical actual duration" value={learned} />
      {service.bufferMinutes !== undefined && service.bufferMinutes > 0 && (
        <InfoRow label="Buffer between visits" value={`${String(service.bufferMinutes)} min`} />
      )}
    </Stack>
  );
}

function RuleDetails({
  isLoading,
  rule,
}: Readonly<{ isLoading: boolean; rule: AppointmentRule | null }>): React.JSX.Element {
  if (isLoading) {
    return <Loader size="xs" />;
  }
  if (rule === null) {
    return (
      <Text size="xs" c="dimmed">
        No extra booking or cancellation limits apply to this service.
      </Text>
    );
  }
  return (
    <Stack gap={6}>
      <Text size="xs" fw={600} c="dimmed" tt="uppercase">
        Booking and cancellation rules
      </Text>
      {rule.maxAdvanceDays !== null && (
        <InfoRow label="Book up to" value={`${String(rule.maxAdvanceDays)} days in advance`} />
      )}
      {rule.minLeadHours !== null && (
        <InfoRow label="Minimum notice" value={`${String(rule.minLeadHours)} hours before start`} />
      )}
      {rule.cancelDeadlineHours !== null && (
        <InfoRow
          label="Cancel or reschedule"
          value={`Up to ${String(rule.cancelDeadlineHours)} hours before start`}
        />
      )}
      {rule.maxActivePerUser !== null && (
        <InfoRow
          label="Active bookings limit"
          value={`${String(rule.maxActivePerUser)} per user`}
        />
      )}
    </Stack>
  );
}

function InfoRow({ label, value }: Readonly<{ label: string; value: string }>): React.JSX.Element {
  return (
    <Group justify="space-between" gap="sm">
      <Text size="xs" c="dimmed">
        {label}
      </Text>
      <Text size="xs" fw={500}>
        {value}
      </Text>
    </Group>
  );
}
