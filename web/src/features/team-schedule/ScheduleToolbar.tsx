import { ActionIcon, Button, Group, SegmentedControl, Select } from '@mantine/core';
import { DatePickerInput } from '@mantine/dates';
import { IconCalendar, IconChevronLeft, IconChevronRight } from '@tabler/icons-react';
import dayjs from 'dayjs';
import type { StaffMember } from '../../api/types';

const RANGE_OPTIONS = [
  { label: 'Day', value: '0' },
  { label: '7 days', value: '6' },
];

export interface ScheduleToolbarProps {
  from: string;
  spanDays: string;
  staffFilter: string | null;
  staff: StaffMember[];
  onChangeFrom: (nextFrom: string) => void;
  onChangeSpan: (nextSpan: string) => void;
  onChangeStaff: (nextStaff: string | null) => void;
}

function ScheduleDateNav({
  from,
  step,
  onChangeFrom,
}: Readonly<{
  from: string;
  step: number;
  onChangeFrom: (nextFrom: string) => void;
}>): React.JSX.Element {
  const shift = (delta: number): void => {
    onChangeFrom(dayjs(from).add(delta, 'day').format('YYYY-MM-DD'));
  };
  return (
    <Group gap="xs" wrap="nowrap">
      <ActionIcon
        variant="default"
        size="lg"
        aria-label="Previous"
        onClick={() => {
          shift(-step);
        }}
      >
        <IconChevronLeft size={16} />
      </ActionIcon>
      <DatePickerInput
        aria-label="Choose date"
        leftSection={<IconCalendar size={15} />}
        valueFormat="ddd, D MMM"
        size="sm"
        w={145}
        value={from}
        onChange={(next) => {
          if (next !== null) {
            onChangeFrom(next);
          }
        }}
      />
      <ActionIcon
        variant="default"
        size="lg"
        aria-label="Next"
        onClick={() => {
          shift(step);
        }}
      >
        <IconChevronRight size={16} />
      </ActionIcon>
    </Group>
  );
}

export function ScheduleToolbar({
  from,
  spanDays,
  staffFilter,
  staff,
  onChangeFrom,
  onChangeSpan,
  onChangeStaff,
}: Readonly<ScheduleToolbarProps>): React.JSX.Element {
  const staffChoices = staff.map((member) => ({
    value: String(member.staffId),
    label: member.fullName,
  }));

  return (
    <Group gap="xs" wrap="wrap">
      <ScheduleDateNav from={from} step={Number(spanDays) + 1} onChangeFrom={onChangeFrom} />
      <Button
        variant="default"
        size="sm"
        onClick={() => {
          onChangeFrom(dayjs().format('YYYY-MM-DD'));
        }}
      >
        Today
      </Button>
      <SegmentedControl
        data={RANGE_OPTIONS}
        value={spanDays}
        onChange={onChangeSpan}
        aria-label="Range"
      />
      <Select
        placeholder="All staff"
        aria-label="Filter by staff"
        clearable
        size="sm"
        w={170}
        data={staffChoices}
        value={staffFilter}
        onChange={onChangeStaff}
      />
    </Group>
  );
}
