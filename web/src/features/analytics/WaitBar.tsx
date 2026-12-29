import { Group, Progress, Stack, Text } from '@mantine/core';

interface WaitBarProps {
  label: string;
  /** The wait in words, e.g. "6 min". */
  value: string;
  minutes: number;
  longestMinutes: number;
  color: string;
}

/** One wait as a figure and a bar, on the scale of the longest wait beside it. */
export function WaitBar({
  label,
  value,
  minutes,
  longestMinutes,
  color,
}: Readonly<WaitBarProps>): React.JSX.Element {
  return (
    <Stack gap="sm">
      <Group justify="space-between" align="baseline">
        <Text size="lg">{label}</Text>
        <Text fz={{ base: 30, sm: 38 }} fw={600} lh={1} lts="-0.02em">
          {value}
        </Text>
      </Group>
      <Progress
        value={longestMinutes === 0 ? 0 : (minutes / longestMinutes) * 100}
        color={color}
        size={10}
        radius="xl"
        aria-label={`${label} wait`}
      />
    </Stack>
  );
}
