import { Stack, Text } from '@mantine/core';

interface LabeledValueProps {
  label: string;
  value: string;
  size?: 'md' | 'lg';
}

/** One fact with its name above it, so a number never stands alone. */
export function LabeledValue({
  label,
  value,
  size = 'md',
}: Readonly<LabeledValueProps>): React.JSX.Element {
  return (
    <Stack gap={2} flex="none">
      <Text size="sm" c="dimmed" lh={1.4}>
        {label}
      </Text>
      <Text fz={size === 'lg' ? 24 : 'md'} fw={600} lh={1.35}>
        {value}
      </Text>
    </Stack>
  );
}
