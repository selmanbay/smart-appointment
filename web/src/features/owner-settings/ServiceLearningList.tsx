import { Group, Progress, SimpleGrid, Stack, Text } from '@mantine/core';
import type { DurationDistribution, ServiceLearning } from '../../api/types';
import { formatCount, formatMeanMinutes, formatPercent, formatRate } from '../../components/format';
import { Rows } from '../../components/layout/Rows';

const NONE = '–';

const DISTRIBUTION_LABEL: Record<DurationDistribution, string> = {
  EXPONENTIAL: 'Exponential',
  GAMMA: 'Gamma',
  LOGNORMAL: 'Lognormal',
};

interface ServiceLearningListProps {
  services: ServiceLearning[];
  trainingServices: number;
}

/** F9: records collected and figures learned, one row per service. */
export function ServiceLearningList({
  services,
  trainingServices,
}: Readonly<ServiceLearningListProps>): React.JSX.Element {
  if (services.length === 0) {
    return <Text c="dimmed">No services yet.</Text>;
  }
  return (
    <Rows>
      {services.map((service) => (
        <Stack key={service.serviceId} gap="md">
          <Group justify="space-between" gap="sm">
            <Text size="lg" fw={600}>
              {service.serviceName}
            </Text>
            <RecordCount service={service} trainingServices={trainingServices} />
          </Group>
          <SimpleGrid cols={{ base: 2, sm: 4 }} spacing="md">
            {listFigures(service).map(({ label, value }) => (
              <Stack key={label} gap={0}>
                <Text size="sm" c="dimmed">
                  {label}
                </Text>
                <Text fw={600}>{value}</Text>
              </Stack>
            ))}
          </SimpleGrid>
        </Stack>
      ))}
    </Rows>
  );
}

function listFigures(service: ServiceLearning): { label: string; value: string }[] {
  const { meanDurationMinutes, servicesPerHour, distribution, noShowRate } = service;
  return [
    {
      label: 'Mean duration',
      value: meanDurationMinutes === null ? NONE : formatMeanMinutes(meanDurationMinutes),
    },
    {
      label: 'Served per hour',
      value: servicesPerHour === null ? NONE : formatRate(servicesPerHour),
    },
    {
      label: 'Distribution',
      value: distribution === null ? NONE : DISTRIBUTION_LABEL[distribution],
    },
    { label: 'No-shows', value: formatPercent(noShowRate) },
  ];
}

function RecordCount({
  service,
  trainingServices,
}: Readonly<{ service: ServiceLearning; trainingServices: number }>): React.JSX.Element {
  const { completedServices, serviceName } = service;
  return (
    <Group gap="sm" wrap="nowrap">
      {!service.isEstimateReady && (
        <Progress
          w={96}
          size="sm"
          radius="xl"
          value={Math.min(100, (completedServices / trainingServices) * 100)}
          aria-label={`Records of ${serviceName}`}
        />
      )}
      <Text size="sm">
        {service.isEstimateReady
          ? formatCount(completedServices, 'record')
          : `${String(completedServices)} of ${String(trainingServices)} records`}
      </Text>
    </Group>
  );
}
