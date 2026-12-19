import { Button, Group, Stack, Text } from '@mantine/core';
import { notifications } from '@mantine/notifications';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { listServices, updateService } from '../../api/catalogApi';
import type { Service } from '../../api/types';
import { Panel } from '../../components/layout/Panel';
import { AddServiceModal, ServiceRuleModal } from './ServiceModals';

function useDeactivateService(organizationId: number) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (service: Service) => updateService(service.serviceId, { isActive: false }),
    onSuccess: async (updated) => {
      notifications.show({ title: 'Service deactivated', message: updated.name });
      await queryClient.invalidateQueries({ queryKey: ['services', organizationId] });
    },
    onError: (error) => {
      notifications.show({ color: 'red', title: 'Update failed', message: error.message });
    },
  });
}

/** UC-11 / UC-12: owner service catalogue and per-service booking rules. */
export function ServicesTab({
  organizationId,
}: Readonly<{ organizationId: number }>): React.JSX.Element {
  const [isAddOpen, setIsAddOpen] = useState(false);
  const [ruleTarget, setRuleTarget] = useState<Service | null>(null);
  const servicesQuery = useQuery({
    queryKey: ['services', organizationId],
    queryFn: () => listServices(organizationId),
  });
  const deactivateMutation = useDeactivateService(organizationId);
  const services = servicesQuery.data ?? [];

  return (
    <Stack gap="md">
      <Group justify="flex-end">
        <Button
          size="sm"
          onClick={() => {
            setIsAddOpen(true);
          }}
        >
          Add service
        </Button>
      </Group>
      <ServiceList
        services={services}
        isSaving={deactivateMutation.isPending}
        onEditRules={setRuleTarget}
        onDeactivate={(service) => {
          deactivateMutation.mutate(service);
        }}
      />
      <AddServiceModal
        organizationId={organizationId}
        isOpen={isAddOpen}
        onClose={() => {
          setIsAddOpen(false);
        }}
      />
      <ServiceRuleModal
        key={ruleTarget?.serviceId ?? 'closed'}
        service={ruleTarget}
        onClose={() => {
          setRuleTarget(null);
        }}
      />
    </Stack>
  );
}

function ServiceList({
  services,
  isSaving,
  onEditRules,
  onDeactivate,
}: Readonly<{
  services: Service[];
  isSaving: boolean;
  onEditRules: (service: Service) => void;
  onDeactivate: (service: Service) => void;
}>): React.JSX.Element {
  if (services.length === 0) {
    return <Text c="dimmed">No active services yet. Add one to accept bookings.</Text>;
  }
  return (
    <Stack gap="sm">
      {services.map((service) => (
        <ServiceRow
          key={service.serviceId}
          service={service}
          isSaving={isSaving}
          onEditRules={() => {
            onEditRules(service);
          }}
          onDeactivate={() => {
            onDeactivate(service);
          }}
        />
      ))}
    </Stack>
  );
}

function ServiceRow({
  service,
  isSaving,
  onEditRules,
  onDeactivate,
}: Readonly<{
  service: Service;
  isSaving: boolean;
  onEditRules: () => void;
  onDeactivate: () => void;
}>): React.JSX.Element {
  const buffer =
    service.bufferMinutes !== undefined && service.bufferMinutes > 0
      ? ` + ${String(service.bufferMinutes)} min buffer`
      : '';
  const prefix = service.description === '' ? '' : `${service.description} · `;
  const summary = `${prefix}${String(service.durationMinutes)} min${buffer}`;
  return (
    <Panel>
      <Group justify="space-between" align="flex-start" wrap="wrap" gap="sm">
        <Stack gap={4}>
          <Text fw={600}>{service.name}</Text>
          <Text size="sm" c="dimmed">
            {summary}
          </Text>
        </Stack>
        <Group gap="xs">
          <Button variant="default" size="xs" onClick={onEditRules}>
            Booking rules
          </Button>
          <Button variant="subtle" color="red" size="xs" loading={isSaving} onClick={onDeactivate}>
            Deactivate
          </Button>
        </Group>
      </Group>
    </Panel>
  );
}
