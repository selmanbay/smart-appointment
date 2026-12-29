import { ActionIcon, Button, Group } from '@mantine/core';
import { DatePickerInput } from '@mantine/dates';
import { IconCalendar, IconChevronLeft, IconChevronRight } from '@tabler/icons-react';
import dayjs from 'dayjs';
import type { ReactNode } from 'react';

interface DayStepperProps {
  day: string;
  /** How far one press goes: a day, or the whole period on screen. */
  stepDays?: number;
  onChange: (nextDay: string) => void;
}

/** Back, forward, any day, or straight back to today. */
export function DayStepper({
  day,
  stepDays = 1,
  onChange,
}: Readonly<DayStepperProps>): React.JSX.Element {
  const today = dayjs().format('YYYY-MM-DD');
  const shift = (days: number): void => {
    onChange(dayjs(day).add(days, 'day').format('YYYY-MM-DD'));
  };
  const pickDay = (picked: string | null): void => {
    onChange(picked ?? day);
  };
  return (
    <Group gap="xs">
      <StepButton
        label="Previous"
        onStep={() => {
          shift(-stepDays);
        }}
      >
        <IconChevronLeft size={18} />
      </StepButton>
      <DatePickerInput
        aria-label="Choose date"
        leftSection={<IconCalendar size={16} />}
        valueFormat="ddd, D MMM"
        w={150}
        value={day}
        onChange={pickDay}
      />
      <StepButton
        label="Next"
        onStep={() => {
          shift(stepDays);
        }}
      >
        <IconChevronRight size={18} />
      </StepButton>
      <Button
        variant="default"
        disabled={day === today}
        onClick={() => {
          onChange(today);
        }}
      >
        Today
      </Button>
    </Group>
  );
}

function StepButton({
  label,
  onStep,
  children,
}: Readonly<{ label: string; onStep: () => void; children: ReactNode }>): React.JSX.Element {
  return (
    <ActionIcon variant="default" size="lg" aria-label={label} onClick={onStep}>
      {children}
    </ActionIcon>
  );
}
