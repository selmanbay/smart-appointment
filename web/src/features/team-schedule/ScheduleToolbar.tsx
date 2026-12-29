import { Group, SegmentedControl, Select } from '@mantine/core';
import type { StaffMember } from '../../api/types';
import { DayStepper } from '../../components/DayStepper';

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
    <Group gap="sm">
      <DayStepper day={from} stepDays={Number(spanDays) + 1} onChange={onChangeFrom} />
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
        w={170}
        data={staffChoices}
        value={staffFilter}
        onChange={onChangeStaff}
      />
    </Group>
  );
}
