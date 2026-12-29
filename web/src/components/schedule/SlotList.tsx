import { Group, SimpleGrid, Stack, Text, UnstyledButton } from '@mantine/core';
import dayjs from 'dayjs';
import type { Slot } from '../../api/types';
import { formatTimeRange } from '../format';
import { formatWait } from '../wait/formatWait';

const NOON_HOUR = 12;

interface SlotListProps {
  slots: Slot[];
  onSelect: (slot: Slot) => void;
}

/** Free times one below the other, each with its own estimated wait (F9). */
export function SlotList({ slots, onSelect }: Readonly<SlotListProps>): React.JSX.Element {
  const isMorning = (slot: Slot): boolean => dayjs(slot.start).hour() < NOON_HOUR;
  const halves = [
    { title: 'Morning', slots: slots.filter(isMorning) },
    { title: 'Afternoon', slots: slots.filter((slot) => !isMorning(slot)) },
  ].filter((half) => half.slots.length > 0);

  return (
    <SimpleGrid cols={{ base: 1, sm: 2 }} spacing="xl" verticalSpacing="lg">
      {halves.map((half) => (
        <Stack key={half.title} gap="xs" role="group" aria-label={half.title}>
          <Group justify="space-between" px="md">
            <Text fw={600}>{half.title}</Text>
            <Text size="sm" c="dimmed">
              Estimated wait
            </Text>
          </Group>
          {half.slots.map((slot) => (
            <SlotRow key={slot.start} slot={slot} onSelect={onSelect} />
          ))}
        </Stack>
      ))}
    </SimpleGrid>
  );
}

function SlotRow({ slot, onSelect }: Readonly<{ slot: Slot; onSelect: (slot: Slot) => void }>) {
  return (
    <UnstyledButton
      variant="slot"
      px="md"
      py={11}
      onClick={() => {
        onSelect(slot);
      }}
    >
      <Group justify="space-between" wrap="nowrap">
        <Text span fw={600}>
          {formatTimeRange(slot.start, slot.end)}
        </Text>
        <Text span>{formatWait(slot.estimatedWaitMinutes ?? null)}</Text>
      </Group>
    </UnstyledButton>
  );
}
