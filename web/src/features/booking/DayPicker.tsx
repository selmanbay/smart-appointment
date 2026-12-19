import { ActionIcon, Group, Paper, SimpleGrid, Stack, Text, UnstyledButton } from '@mantine/core';
import { DatePickerInput } from '@mantine/dates';
import { IconCalendar, IconChevronLeft, IconChevronRight } from '@tabler/icons-react';
import dayjs from 'dayjs';
import { useState } from 'react';

const DAYS_IN_WEEK = 7;

function buildWeek(weekStart: string): string[] {
  return Array.from({ length: DAYS_IN_WEEK }, (_, index) =>
    dayjs(weekStart).add(index, 'day').format('YYYY-MM-DD'),
  );
}

/** Apple-style horizontal week strip with a calendar jump picker. */
export function DayPicker({
  value,
  onChange,
}: Readonly<{ value: string | null; onChange: (day: string) => void }>): React.JSX.Element {
  const today = dayjs().format('YYYY-MM-DD');
  const [weekStart, setWeekStart] = useState(() => value ?? today);
  const days = buildWeek(weekStart);

  const shiftWeek = (deltaDays: number): void => {
    const candidate = dayjs(weekStart).add(deltaDays, 'day');
    setWeekStart(candidate.isBefore(today, 'day') ? today : candidate.format('YYYY-MM-DD'));
  };

  return (
    <Stack gap="md">
      <WeekToolbar
        weekStart={weekStart}
        today={today}
        value={value}
        onShift={shiftWeek}
        onJump={(next) => {
          setWeekStart(next);
          onChange(next);
        }}
      />
      <SimpleGrid cols={7} spacing="xs">
        {days.map((day) => (
          <DayCell
            key={day}
            day={day}
            isSelected={value === day}
            isPast={dayjs(day).isBefore(today, 'day')}
            onSelect={() => {
              onChange(day);
            }}
          />
        ))}
      </SimpleGrid>
    </Stack>
  );
}

function WeekToolbar({
  weekStart,
  today,
  value,
  onShift,
  onJump,
}: Readonly<{
  weekStart: string;
  today: string;
  value: string | null;
  onShift: (deltaDays: number) => void;
  onJump: (day: string) => void;
}>): React.JSX.Element {
  return (
    <Group justify="space-between" align="center" wrap="wrap" gap="sm">
      <WeekNav
        weekStart={weekStart}
        canGoBack={dayjs(weekStart).isAfter(today, 'day')}
        onShift={onShift}
      />
      <DatePickerInput
        aria-label="Jump to date"
        placeholder="Pick any date"
        leftSection={<IconCalendar size={15} />}
        valueFormat="D MMM YYYY"
        size="xs"
        w={160}
        minDate={today}
        value={value}
        onChange={(next) => {
          if (next !== null) {
            onJump(next);
          }
        }}
      />
    </Group>
  );
}

function WeekNav({
  weekStart,
  canGoBack,
  onShift,
}: Readonly<{
  weekStart: string;
  canGoBack: boolean;
  onShift: (deltaDays: number) => void;
}>): React.JSX.Element {
  return (
    <Group gap="xs">
      <ActionIcon
        variant="default"
        size="sm"
        disabled={!canGoBack}
        aria-label="Previous week"
        onClick={() => {
          onShift(-DAYS_IN_WEEK);
        }}
      >
        <IconChevronLeft size={15} />
      </ActionIcon>
      <Text fw={600} size="sm">
        {dayjs(weekStart).format('MMMM YYYY')}
      </Text>
      <ActionIcon
        variant="default"
        size="sm"
        aria-label="Next week"
        onClick={() => {
          onShift(DAYS_IN_WEEK);
        }}
      >
        <IconChevronRight size={15} />
      </ActionIcon>
    </Group>
  );
}

function DayCell({
  day,
  isSelected,
  isPast,
  onSelect,
}: Readonly<{
  day: string;
  isSelected: boolean;
  isPast: boolean;
  onSelect: () => void;
}>): React.JSX.Element {
  return (
    <UnstyledButton disabled={isPast} onClick={onSelect} aria-pressed={isSelected}>
      <Paper
        withBorder
        py="sm"
        px={4}
        bg={isSelected ? 'accent.7' : 'white'}
        c={isSelected ? 'white' : undefined}
      >
        <Stack gap={2} align="center">
          <Text size="xs" c={isSelected ? 'gray.3' : 'dimmed'}>
            {dayjs(day).format('ddd')}
          </Text>
          <Text size="lg" fw={600} lh={1.2}>
            {dayjs(day).format('D')}
          </Text>
        </Stack>
      </Paper>
    </UnstyledButton>
  );
}
