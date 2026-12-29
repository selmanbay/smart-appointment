import { Grid, Group, Stack, Text } from '@mantine/core';
import type { AnalyticsFigures } from '../../api/types';
import { formatCount, formatPercent, formatRate, formatRating } from '../../components/format';
import { Rows } from '../../components/layout/Rows';
import { WaitComparison } from './WaitComparison';

interface Figure {
  label: string;
  value: string;
  detail?: string;
}

function describeRate(perHour: number | null): string {
  return perHour === null ? 'Not measured' : formatRate(perHour);
}

function buildFigures(total: AnalyticsFigures): Figure[] {
  return [
    {
      label: 'Booked',
      value: String(total.booked),
      detail: `${String(total.completed)} completed`,
    },
    {
      label: 'Working time booked',
      value: total.occupancy === null ? 'Not measured' : formatPercent(total.occupancy),
    },
    { label: 'Arrivals per hour', value: describeRate(total.arrivalsPerHour) },
    { label: 'Served per hour', value: describeRate(total.servicesPerHour) },
    {
      label: 'Cancelled',
      value: formatPercent(total.cancellationRate),
      detail: formatCount(total.cancelled, 'appointment'),
    },
    {
      label: 'No-shows',
      value: formatPercent(total.noShowRate),
      detail: formatCount(total.noShows, 'appointment'),
    },
    {
      label: 'Rating',
      value: total.meanRating === null ? 'No ratings yet' : formatRating(total.meanRating),
    },
  ];
}

/** UC-15: the organization's totals for the period, the waiting time first. */
export function FigureGrid({ total }: Readonly<{ total: AnalyticsFigures }>): React.JSX.Element {
  return (
    <Grid gap={{ base: 32, md: 64 }} align="center">
      <Grid.Col span={{ base: 12, md: 7 }}>
        <WaitComparison total={total} />
      </Grid.Col>
      <Grid.Col span={{ base: 12, md: 5 }}>
        <Rows isCompact>
          {buildFigures(total).map((figure) => (
            <FigureRow key={figure.label} figure={figure} />
          ))}
        </Rows>
      </Grid.Col>
    </Grid>
  );
}

function FigureRow({ figure }: Readonly<{ figure: Figure }>): React.JSX.Element {
  return (
    <Group justify="space-between" wrap="nowrap" mih={68}>
      <Stack gap={0}>
        <Text>{figure.label}</Text>
        {figure.detail !== undefined && (
          <Text size="sm" c="dimmed">
            {figure.detail}
          </Text>
        )}
      </Stack>
      <Text fz={26} fw={600} lts="-0.01em" ta="right">
        {figure.value}
      </Text>
    </Group>
  );
}
