import { ActionIcon, Group, Radio, Stack, Text, Tooltip } from '@mantine/core';
import { IconInfoCircle } from '@tabler/icons-react';
import type { Service } from '../../api/types';

interface ServicePickerProps {
  services: Service[];
  value: number | null;
  onChange: (serviceId: number) => void;
  onInspect?: (service: Service) => void;
}

export function ServicePicker({
  services,
  value,
  onChange,
  onInspect,
}: Readonly<ServicePickerProps>): React.JSX.Element {
  return (
    <Radio.Group
      value={value === null ? null : String(value)}
      onChange={(next) => {
        onChange(Number(next));
      }}
    >
      <Stack gap="sm">
        {services.map((service) => (
          <Radio.Card key={service.serviceId} value={String(service.serviceId)} p="md">
            <Group justify="space-between" wrap="nowrap" align="center" gap="sm">
              <Group wrap="nowrap" align="flex-start" gap="sm">
                <Radio.Indicator mt={2} />
                <Stack gap={4}>
                  <Text fw={600}>{service.name}</Text>
                  <Text size="sm" c="dimmed">
                    {service.description !== '' ? `${service.description} · ` : ''}
                    {service.durationMinutes} min
                  </Text>
                </Stack>
              </Group>
              {onInspect !== undefined && (
                <Tooltip label="Service details and rules">
                  <ActionIcon
                    variant="subtle"
                    color="gray"
                    aria-label={`Details for ${service.name}`}
                    onClick={(event) => {
                      event.stopPropagation();
                      onInspect(service);
                    }}
                  >
                    <IconInfoCircle size={18} />
                  </ActionIcon>
                </Tooltip>
              )}
            </Group>
          </Radio.Card>
        ))}
      </Stack>
    </Radio.Group>
  );
}
