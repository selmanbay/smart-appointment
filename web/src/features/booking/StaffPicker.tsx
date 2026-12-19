import { Radio, Stack, Text } from '@mantine/core';
import type { StaffOption } from '../../api/types';
import { StaffOptionCard } from './StaffOptionCard';

interface StaffPickerProps {
  staffOptions: StaffOption[];
  value: number | null;
  onChange: (staffId: number) => void;
  onClear?: () => void;
}

export function StaffPicker({
  staffOptions,
  value,
  onChange,
  onClear,
}: Readonly<StaffPickerProps>): React.JSX.Element {
  if (staffOptions.length === 0) {
    return <Text c="dimmed">No staff members provide this service on the chosen day.</Text>;
  }
  return (
    <Radio.Group
      value={value === null ? null : String(value)}
      onChange={(next) => {
        onChange(Number(next));
      }}
    >
      <Stack gap="sm">
        {staffOptions.map((staff) => (
          <StaffOptionCard
            key={staff.staffId}
            staff={staff}
            onDoubleClick={() => {
              if (value === staff.staffId) {
                onClear?.();
              }
            }}
          />
        ))}
      </Stack>
    </Radio.Group>
  );
}
