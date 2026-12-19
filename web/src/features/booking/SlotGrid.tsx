import { Badge, Box, Group, Radio, ScrollArea, Stack, Text } from '@mantine/core';
import type { Slot } from '../../api/types';
import { formatMinutes, formatTime } from '../../components/format';

interface SlotGridProps {
  slots: Slot[];
  selectedStart: string | null;
  onSelect: (start: string) => void;
  onClear?: () => void;
}

/** Apple Calendar-style vertical timeline of free slots with double-click deselect. */
export function SlotGrid({
  slots,
  selectedStart,
  onSelect,
  onClear,
}: Readonly<SlotGridProps>): React.JSX.Element {
  if (slots.length === 0) {
    return <Text c="dimmed">No free slots on this day. Try another date.</Text>;
  }

  return (
    <ScrollArea.Autosize mah={380} offsetScrollbars>
      <Radio.Group value={selectedStart} onChange={onSelect}>
        <Stack gap="xs">
          {slots.map((slot) => (
            <TimelineSlotRow
              key={slot.start}
              slot={slot}
              isSelected={selectedStart === slot.start}
              onDoubleClick={() => {
                if (selectedStart === slot.start) {
                  onClear?.();
                }
              }}
            />
          ))}
        </Stack>
      </Radio.Group>
    </ScrollArea.Autosize>
  );
}

function TimelineSlotRow({
  slot,
  isSelected,
  onDoubleClick,
}: Readonly<{
  slot: Slot;
  isSelected: boolean;
  onDoubleClick: () => void;
}>): React.JSX.Element {
  const startLabel = formatTime(slot.start);
  const endLabel = formatTime(slot.end);
  const hasWait = slot.estimatedWaitMinutes !== undefined && slot.estimatedWaitMinutes > 0;
  const waitLabel = hasWait ? `Wait ${formatMinutes(slot.estimatedWaitMinutes ?? 0)}` : 'Available';

  return (
    <Group wrap="nowrap" align="center" gap="md">
      <Box w={56}>
        <Text size="md" fw={isSelected ? 600 : 500} c={isSelected ? 'dark' : 'dimmed'}>
          {startLabel}
        </Text>
      </Box>
      <Radio.Card value={slot.start} px="md" py="sm" flex={1} onDoubleClick={onDoubleClick}>
        <Group justify="space-between" align="center" wrap="nowrap" gap="sm">
          <Group gap="sm" wrap="nowrap">
            <Radio.Indicator size="xs" />
            <Text size="md" fw={600}>
              {startLabel} – {endLabel}
            </Text>
          </Group>
          <Badge color={hasWait ? 'yellow' : 'gray'} variant="light" size="sm">
            {waitLabel}
          </Badge>
        </Group>
      </Radio.Card>
    </Group>
  );
}
