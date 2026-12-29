import { Button, Group, Stack, Text } from '@mantine/core';
import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { listServices, listStaff } from '../../api/catalogApi';
import type { Service, StaffMember } from '../../api/types';
import { formatCount } from '../../components/format';
import { Rows } from '../../components/layout/Rows';
import { LeadingFigure } from '../../components/LeadingFigure';
import { DeactivateServiceDialog } from './DeactivateServiceDialog';
import { AddServiceModal, ServiceRuleModal } from './ServiceModals';

function useServicesTabData(organizationId: number) {
  const servicesQuery = useQuery({
    queryKey: ['services', organizationId],
    queryFn: () => listServices(organizationId),
  });
  const staffQuery = useQuery({
    queryKey: ['staff', organizationId],
    queryFn: () => listStaff(organizationId),
  });
  return { services: servicesQuery.data ?? [], staffList: staffQuery.data ?? [] };
}

/** UC-11 / UC-12: owner service catalogue and per-service booking rules. */
export function ServicesTab({
  organizationId,
}: Readonly<{ organizationId: number }>): React.JSX.Element {
  const [isAddOpen, setIsAddOpen] = useState(false);
  const [ruleTarget, setRuleTarget] = useState<Service | null>(null);
  const { services, staffList } = useServicesTabData(organizationId);
  const [deactivateTarget, setDeactivateTarget] = useState<Service | null>(null);

  return (
    <Stack gap="xl">
      <Group justify="space-between">
        <Text c="dimmed">{formatCount(services.length, 'active service')}</Text>
        <Button
          onClick={() => {
            setIsAddOpen(true);
          }}
        >
          Add service
        </Button>
      </Group>
      <ServiceList
        services={services}
        staffList={staffList}
        onEditRules={setRuleTarget}
        onDeactivate={setDeactivateTarget}
      />
      <DeactivateServiceDialog
        organizationId={organizationId}
        service={deactivateTarget}
        onClose={() => {
          setDeactivateTarget(null);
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

function staffNamesForService(serviceId: number, staffList: StaffMember[]): string {
  const assigned = staffList
    .filter((member) => member.serviceIds.includes(serviceId))
    .map((member) => member.fullName);
  return assigned.length === 0 ? 'No staff assigned' : assigned.join(', ');
}

function ServiceList({
  services,
  staffList,
  onEditRules,
  onDeactivate,
}: Readonly<{
  services: Service[];
  staffList: StaffMember[];
  onEditRules: (service: Service) => void;
  onDeactivate: (service: Service) => void;
}>): React.JSX.Element {
  if (services.length === 0) {
    return <Text c="dimmed">No active services yet. Add one to accept bookings.</Text>;
  }
  return (
    <Rows>
      {services.map((service) => (
        <ServiceRow
          key={service.serviceId}
          service={service}
          assignedStaff={staffNamesForService(service.serviceId, staffList)}
          onEditRules={() => {
            onEditRules(service);
          }}
          onDeactivate={() => {
            onDeactivate(service);
          }}
        />
      ))}
    </Rows>
  );
}

function ServiceRow({
  service,
  assignedStaff,
  onEditRules,
  onDeactivate,
}: Readonly<{
  service: Service;
  assignedStaff: string;
  onEditRules: () => void;
  onDeactivate: () => void;
}>): React.JSX.Element {
  const bufferMinutes = service.bufferMinutes ?? 0;
  return (
    <Group justify="space-between" gap="md">
      <Group align="flex-start" wrap="nowrap" gap="lg">
        <LeadingFigure
          value={String(service.durationMinutes)}
          unit={bufferMinutes > 0 ? `+${String(bufferMinutes)} min` : 'min'}
        />
        <Stack gap={2}>
          <Text fw={600}>{service.name}</Text>
          {service.description !== '' && <Text size="sm">{service.description}</Text>}
          <Text size="sm" c="dimmed">
            {assignedStaff}
          </Text>
        </Stack>
      </Group>
      <Group gap="xs">
        <Button variant="default" onClick={onEditRules}>
          Booking rules
        </Button>
        <Button variant="subtle" color="red" onClick={onDeactivate}>
          Deactivate
        </Button>
      </Group>
    </Group>
  );
}
