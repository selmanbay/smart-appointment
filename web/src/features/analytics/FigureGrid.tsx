import { SimpleGrid, Stack, Text } from '@mantine/core';
import type { AnalyticsFigures } from '../../api/types';
import { formatMeanMinutes, formatPercent, formatRating } from '../../components/format';
import { Panel } from '../../components/layout/Panel';

const NOT_MEASURED = 'Not measured';

interface Figure {
  label: string;
  value: string;
  detail: string;
}

function figuresOf(total: AnalyticsFigures): Figure[] {
  return [
    {
      label: 'Booked',
      value: String(total.booked),
      detail: `${String(total.completed)} completed`,
    },
    {
      label: 'Cancellation rate',
      value: formatPercent(total.cancellationRate),
      detail: `${String(total.cancelled)} cancelled`,
    },
    {
      label: 'No-show rate',
      value: formatPercent(total.noShowRate),
      detail: `${String(total.noShows)} no-shows`,
    },
    {
      label: 'Mean wait',
      value:
        total.meanWaitMinutes === null ? NOT_MEASURED : formatMeanMinutes(total.meanWaitMinutes),
      detail: 'From check-in to service start',
    },
    {
      label: 'Occupancy',
      value: total.occupancy === null ? NOT_MEASURED : formatPercent(total.occupancy),
      detail: 'Booked share of working time',
    },
    {
      label: 'Mean rating',
      value: total.meanRating === null ? 'No ratings yet' : formatRating(total.meanRating),
      detail: 'From customer feedback',
    },
  ];
}

/** UC-15: the organization's totals for the period, one panel per figure. */
export function FigureGrid({ total }: Readonly<{ total: AnalyticsFigures }>): React.JSX.Element {
  return (
    <SimpleGrid cols={{ base: 1, xs: 2, md: 3 }} spacing="md">
      {figuresOf(total).map((figure) => (
        <Panel key={figure.label}>
          <Stack gap="xs">
            <Text size="sm" c="dimmed">
              {figure.label}
            </Text>
            <Text size="xl" fw={600}>
              {figure.value}
            </Text>
            <Text size="xs" c="dimmed">
              {figure.detail}
            </Text>
          </Stack>
        </Panel>
      ))}
    </SimpleGrid>
  );
}
