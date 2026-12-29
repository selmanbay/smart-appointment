import { Button, Grid, Group, Stack, Text, Title } from '@mantine/core';
import type { DurationOption, DurationSuggestion } from '../../api/types';
import { formatDuration, formatMeanMinutes, formatMinutes } from '../../components/format';
import { formatWait } from '../../components/wait/formatWait';
import { WaitBar } from './WaitBar';

interface DurationComparisonProps {
  suggestion: DurationSuggestion;
  onAccept: () => void;
}

function findLongestWait({ meanWaitMinutesByPosition }: DurationOption): number {
  return Math.round(Math.max(0, ...meanWaitMinutesByPosition));
}

/** One service: what it needs, and what the owner gains and gives up. */
export function DurationComparison({
  suggestion,
  onAccept,
}: Readonly<DurationComparisonProps>): React.JSX.Element {
  const { serviceName, medianDurationMinutes, current, suggested } = suggestion;
  return (
    <Grid gap={{ base: 40, md: 56 }}>
      <Grid.Col span={{ base: 12, md: 6 }}>
        <Stack gap="lg" align="flex-start">
          <Title order={2} fz={{ base: 24, sm: 28 }} lh={1.15}>
            {`${serviceName} needs ${formatMinutes(suggested.durationMinutes)}, not ${String(current.durationMinutes)}`}
          </Title>
          <Text size="lg">Visits usually take {formatMeanMinutes(medianDurationMinutes)}.</Text>
          <Button size="md" onClick={onAccept}>
            Change to {formatMinutes(suggested.durationMinutes)}
          </Button>
        </Stack>
      </Grid.Col>
      <Grid.Col span={{ base: 12, md: 6 }}>
        <Outcome suggestion={suggestion} />
      </Grid.Col>
    </Grid>
  );
}

function Outcome({ suggestion }: Readonly<{ suggestion: DurationSuggestion }>): React.JSX.Element {
  const { current, suggested, runMinutes } = suggestion;
  const waits = [
    { label: 'Now', minutes: findLongestWait(current), color: 'gray.5' },
    {
      label: `With ${formatMinutes(suggested.durationMinutes)}`,
      minutes: findLongestWait(suggested),
      color: 'accent',
    },
  ];
  const longestMinutes = Math.max(...waits.map(({ minutes }) => minutes));
  return (
    <Stack gap={28}>
      <Text fw={600}>Longest wait when fully booked</Text>
      {waits.map(({ label, minutes, color }) => (
        <WaitBar
          key={label}
          label={label}
          value={formatWait(minutes)}
          minutes={minutes}
          longestMinutes={longestMinutes}
          color={color}
        />
      ))}
      <Group justify="space-between">
        <Text c="dimmed">Appointments in {formatDuration(runMinutes)}</Text>
        <Text size="lg" fw={600}>
          {`${String(current.meanWaitMinutesByPosition.length)} → ${String(suggested.meanWaitMinutesByPosition.length)}`}
        </Text>
      </Group>
    </Stack>
  );
}
