import { ActionIcon, Group, SimpleGrid, Stack, Text, UnstyledButton } from '@mantine/core';
import { DatePickerInput } from '@mantine/dates';
import { IconCalendar, IconChevronLeft, IconChevronRight } from '@tabler/icons-react';
import dayjs from 'dayjs';
import { useState } from 'react';
import { DAYS_IN_WEEK, shiftDay } from './days';
import type { BookingWindow } from './useBookingWindow';

interface DayPickerProps {
  value: string | null;
  bookingWindow: BookingWindow;
  onChange: (day: string) => void;
}

/** Weeks are counted from the first bookable day, so the strip never starts in the past. */
function findWeekStart(day: string, firstDay: string): string {
  const weeks = Math.floor(dayjs(day).diff(dayjs(firstDay), 'day') / DAYS_IN_WEEK);
  return shiftDay(firstDay, Math.max(weeks, 0) * DAYS_IN_WEEK);
}

/** Seven days at a time, with a date field for days further away. */
export function DayPicker({
  value,
  bookingWindow,
  onChange,
}: Readonly<DayPickerProps>): React.JSX.Element {
  const { firstDay, lastDay } = bookingWindow;
  const [weekStart, setWeekStart] = useState(() => findWeekStart(value ?? firstDay, firstDay));
  const days = Array.from({ length: DAYS_IN_WEEK }, (_, index) => shiftDay(weekStart, index));

  return (
    <Stack gap="sm">
      <WeekToolbar
        weekStart={weekStart}
        value={value}
        bookingWindow={bookingWindow}
        onShift={(count) => {
          setWeekStart(shiftDay(weekStart, count));
        }}
        onJump={(day) => {
          setWeekStart(findWeekStart(day, firstDay));
          onChange(day);
        }}
      />
      <SimpleGrid cols={DAYS_IN_WEEK} spacing={{ base: 4, sm: 'xs' }} role="group" aria-label="Day">
        {days.map((day) => (
          <DayButton
            key={day}
            day={day}
            isSelected={day === value}
            isDisabled={lastDay !== null && day > lastDay}
            onSelect={onChange}
          />
        ))}
      </SimpleGrid>
    </Stack>
  );
}

function WeekToolbar({
  weekStart,
  value,
  bookingWindow,
  onShift,
  onJump,
}: Readonly<{
  weekStart: string;
  value: string | null;
  bookingWindow: BookingWindow;
  onShift: (count: number) => void;
  onJump: (day: string) => void;
}>): React.JSX.Element {
  const { firstDay, lastDay } = bookingWindow;
  return (
    <Group justify="space-between" gap="sm">
      <Group gap="xs">
        <ActionIcon
          variant="default"
          size="lg"
          aria-label="Previous week"
          disabled={weekStart <= firstDay}
          onClick={() => {
            onShift(-DAYS_IN_WEEK);
          }}
        >
          <IconChevronLeft size={18} />
        </ActionIcon>
        <Text fw={600}>{dayjs(weekStart).format('MMMM YYYY')}</Text>
        <ActionIcon
          variant="default"
          size="lg"
          aria-label="Next week"
          disabled={lastDay !== null && shiftDay(weekStart, DAYS_IN_WEEK) > lastDay}
          onClick={() => {
            onShift(DAYS_IN_WEEK);
          }}
        >
          <IconChevronRight size={18} />
        </ActionIcon>
      </Group>
      <DateField value={value} bookingWindow={bookingWindow} onJump={onJump} />
    </Group>
  );
}

/** For days further away than a few weeks. */
function DateField({
  value,
  bookingWindow: { firstDay, lastDay },
  onJump,
}: Readonly<{
  value: string | null;
  bookingWindow: BookingWindow;
  onJump: (day: string) => void;
}>): React.JSX.Element {
  return (
    <DatePickerInput
      aria-label="Pick a date"
      placeholder="Pick a date"
      leftSection={<IconCalendar size={16} />}
      valueFormat="D MMM YYYY"
      w={160}
      minDate={firstDay}
      maxDate={lastDay ?? undefined}
      value={value}
      onChange={(day) => {
        if (day !== null) {
          onJump(day);
        }
      }}
    />
  );
}

function DayButton({
  day,
  isSelected,
  isDisabled,
  onSelect,
}: Readonly<{
  day: string;
  isSelected: boolean;
  isDisabled: boolean;
  onSelect: (day: string) => void;
}>): React.JSX.Element {
  return (
    <UnstyledButton
      variant="slot"
      py="xs"
      ta="center"
      disabled={isDisabled}
      aria-pressed={isSelected}
      aria-label={dayjs(day).format('dddd D MMMM')}
      onClick={() => {
        onSelect(day);
      }}
    >
      <Text span display="block" size="sm" lh={1.4}>
        {dayjs(day).format('ddd')}
      </Text>
      <Text span display="block" size="lg" fw={600} lh={1.3}>
        {dayjs(day).format('D')}
      </Text>
    </UnstyledButton>
  );
}
