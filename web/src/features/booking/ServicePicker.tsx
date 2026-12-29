import { Button, Flex, Group, Skeleton, Stack, Text } from '@mantine/core';
import type { Service } from '../../api/types';
import { formatMinutes } from '../../components/format';
import { LabeledValue } from '../../components/LabeledValue';
import { Rows } from '../../components/layout/Rows';

interface ServicePickerProps {
  services: Service[];
  onSelect: (serviceId: number) => void;
  onInspect: (service: Service) => void;
}

export function ServicePicker({
  services,
  onSelect,
  onInspect,
}: Readonly<ServicePickerProps>): React.JSX.Element {
  if (services.length === 0) {
    return <Skeleton h={88} aria-label="Loading services" />;
  }
  return (
    <Rows>
      {services.map((service) => (
        <ServiceRow
          key={service.serviceId}
          service={service}
          onSelect={onSelect}
          onInspect={onInspect}
        />
      ))}
    </Rows>
  );
}

function ServiceRow({
  service,
  onSelect,
  onInspect,
}: Readonly<{ service: Service } & Omit<ServicePickerProps, 'services'>>): React.JSX.Element {
  return (
    <Flex
      direction={{ base: 'column', sm: 'row' }}
      align={{ base: 'stretch', sm: 'center' }}
      gap="md"
    >
      <Stack gap={0} flex={1} miw={0}>
        <Text size="lg" fw={600} lh={1.35}>
          {service.name}
        </Text>
        {service.description !== '' && <Text c="dimmed">{service.description}</Text>}
      </Stack>
      <Group gap="md" justify="space-between">
        <LabeledValue label="Duration" value={formatMinutes(service.durationMinutes)} />
        <Group gap="xs">
          <Button
            variant="subtle"
            aria-label={`Details of ${service.name}`}
            onClick={() => {
              onInspect(service);
            }}
          >
            Details
          </Button>
          <Button
            variant="default"
            aria-label={`Select ${service.name}`}
            onClick={() => {
              onSelect(service.serviceId);
            }}
          >
            Select
          </Button>
        </Group>
      </Group>
    </Flex>
  );
}
