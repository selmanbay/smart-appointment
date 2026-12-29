import { Group, Stack, Text, Title } from '@mantine/core';
import type { AnalyticsFigures } from '../../api/types';
import { formatMeanMinutes } from '../../components/format';
import { Spotlight } from '../../components/layout/Spotlight';
import { WaitBar } from './WaitBar';

const NOT_MEASURED = 'Not measured';

function describeWait(minutes: number | null): string {
  return minutes === null ? NOT_MEASURED : formatMeanMinutes(minutes);
}

/** Both waits on one scale: how close SRS Eq. 4 came to what customers really waited. */
export function WaitComparison({
  total,
}: Readonly<{ total: AnalyticsFigures }>): React.JSX.Element {
  const { meanEstimatedWaitMinutes, meanWaitMinutes, meanEstimationErrorMinutes } = total;
  const longestMinutes = Math.max(meanEstimatedWaitMinutes ?? 0, meanWaitMinutes ?? 0);
  return (
    <Spotlight>
      <Stack gap={32}>
        <Title order={2}>Waiting time</Title>
        <WaitBar
          label="Estimated"
          value={describeWait(meanEstimatedWaitMinutes)}
          minutes={meanEstimatedWaitMinutes ?? 0}
          longestMinutes={longestMinutes}
          color="gray.5"
        />
        <WaitBar
          label="Measured"
          value={describeWait(meanWaitMinutes)}
          minutes={meanWaitMinutes ?? 0}
          longestMinutes={longestMinutes}
          color="accent"
        />
        <Group justify="space-between">
          <Text c="dimmed">Mean difference per visit</Text>
          <Text size="lg" fw={600}>
            {meanEstimationErrorMinutes === null
              ? NOT_MEASURED
              : `± ${formatMeanMinutes(meanEstimationErrorMinutes)}`}
          </Text>
        </Group>
      </Stack>
    </Spotlight>
  );
}
