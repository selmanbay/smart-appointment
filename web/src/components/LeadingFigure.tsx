import { Stack, Text } from '@mantine/core';

interface LeadingFigureProps {
  value: string;
  unit: string;
}

/** The number a row is about, set large at its start, so a list scans by it. */
export function LeadingFigure({ value, unit }: Readonly<LeadingFigureProps>): React.JSX.Element {
  return (
    <Stack gap={4} w={{ base: 64, sm: 84 }} flex="none">
      <Text fz={{ base: 22, sm: 26 }} fw={600} lh={1} lts="-0.02em">
        {value}
      </Text>
      <Text size="sm" c="dimmed" lh={1}>
        {unit}
      </Text>
    </Stack>
  );
}
