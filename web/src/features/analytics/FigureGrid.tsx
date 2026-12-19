import { Divider, Group, Progress, SimpleGrid, Stack, Text } from '@mantine/core';
import type { AnalyticsFigures } from '../../api/types';
import { formatMeanMinutes, formatPercent, formatRating } from '../../components/format';
import { Panel } from '../../components/layout/Panel';

const NOT_MEASURED = 'Not measured';

interface Figure {
  label: string;
  value: string;
  detail: string;
  progress?: number;
}

function countFigures(total: AnalyticsFigures): Figure[] {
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
      label: 'Occupancy',
      value: total.occupancy === null ? NOT_MEASURED : formatPercent(total.occupancy),
      detail: 'Booked share of working time',
      progress: total.occupancy === null ? undefined : total.occupancy * 100,
    },
  ];
}

function minutesOrNotMeasured(minutes: number | null, prefix = ''): string {
  return minutes === null ? NOT_MEASURED : `${prefix}${formatMeanMinutes(minutes)}`;
}

/** Measured against estimated waiting time: how well SRS Eq. 4 predicted the wait. */
function waitFigures(total: AnalyticsFigures): Figure[] {
  return [
    {
      label: 'Mean wait',
      value: minutesOrNotMeasured(total.meanWaitMinutes),
      detail: 'From check-in to service start',
    },
    {
      label: 'Estimated wait',
      value: minutesOrNotMeasured(total.meanEstimatedWaitMinutes),
      detail: 'What the system predicted for the same visits',
    },
    {
      label: 'Estimate error',
      value: minutesOrNotMeasured(total.meanEstimationErrorMinutes, '± '),
      detail: 'Mean gap between estimate and measured wait',
    },
    {
      label: 'Mean rating',
      value: total.meanRating === null ? 'No ratings yet' : formatRating(total.meanRating),
      detail: 'From customer feedback',
    },
  ];
}

function FigureRow({
  title,
  figures,
}: Readonly<{ title: string; figures: Figure[] }>): React.JSX.Element {
  return (
    <Stack gap="xs">
      <Text size="xs" fw={600} c="dimmed" tt="uppercase">
        {title}
      </Text>
      <SimpleGrid cols={{ base: 1, xs: 2, md: 4 }} spacing="md">
        {figures.map((figure) => (
          <Panel key={figure.label}>
            <Stack gap="xs" justify="space-between" h="100%">
              <Group justify="space-between" align="center">
                <Text size="xs" fw={500} c="dimmed">
                  {figure.label}
                </Text>
              </Group>
              <Text size="xl" fw={600} ff="monospace">
                {figure.value}
              </Text>
              {figure.progress !== undefined && (
                <Progress value={figure.progress} size="xs" radius="xl" aria-label={figure.label} />
              )}
              <Text size="xs" c="dimmed">
                {figure.detail}
              </Text>
            </Stack>
          </Panel>
        ))}
      </SimpleGrid>
    </Stack>
  );
}

/** UC-15: the organization's totals for the period, grouped by volume and waiting accuracy. */
export function FigureGrid({ total }: Readonly<{ total: AnalyticsFigures }>): React.JSX.Element {
  return (
    <Stack gap="md">
      <FigureRow title="Volume and occupancy" figures={countFigures(total)} />
      <Divider />
      <FigureRow title="Waiting time and feedback" figures={waitFigures(total)} />
    </Stack>
  );
}
