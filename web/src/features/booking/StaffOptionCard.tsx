import { Divider, Group, Progress, Radio, Stack, Text } from '@mantine/core';
import type { StaffOption } from '../../api/types';
import { formatMinutes, formatTime } from '../../components/format';

function StaffCardHeader({ staff }: Readonly<{ staff: StaffOption }>): React.JSX.Element {
  const availability =
    staff.nextFreeTime === '' ? 'No free slots' : `next free ${formatTime(staff.nextFreeTime)}`;
  const detail = staff.title === '' ? availability : `${staff.title} · ${availability}`;
  return (
    <Group justify="space-between" align="flex-start" wrap="nowrap" gap="sm">
      <Stack gap={2} flex={1}>
        <Text fw={600} size="md">
          {staff.fullName}
        </Text>
        <Text size="xs" c="dimmed">
          {detail}
        </Text>
      </Stack>
      <Stack gap={0} align="flex-end" w="max-content">
        <Text fw={600} size="md">
          {formatMinutes(staff.estimatedWaitMinutes)}
        </Text>
        <Text size="xs" c="dimmed">
          estimated wait
        </Text>
      </Stack>
    </Group>
  );
}

/** One selectable staff member with the facts behind the recommendation (UC-18, UC-19). */
export function StaffOptionCard({
  staff,
  onDoubleClick,
}: Readonly<{ staff: StaffOption; onDoubleClick?: () => void }>): React.JSX.Element {
  const reason = staff.recommendationReason ?? 'shortest estimated wait';
  const loadPercent =
    staff.totalSlots > 0
      ? Math.min(100, Math.round((staff.bookedSlots / staff.totalSlots) * 100))
      : 0;

  return (
    <Radio.Card value={String(staff.staffId)} p="md" onDoubleClick={onDoubleClick}>
      <Group wrap="nowrap" align="flex-start" gap="sm">
        <Radio.Indicator mt={3} />
        <Stack gap="xs" flex={1}>
          <StaffCardHeader staff={staff} />
          <Progress value={loadPercent} size="xs" radius="xl" aria-label="Booked share" />
          <Group justify="space-between" gap="sm">
            <Text size="xs" c="dimmed">
              {staff.bookedSlots} of {staff.totalSlots} slots booked
            </Text>
            {staff.meanRating !== null && (
              <Text size="xs" c="dimmed">
                Rating {staff.meanRating.toFixed(1)}
              </Text>
            )}
          </Group>
          {staff.isRecommended && (
            <>
              <Divider />
              <Text size="xs" fw={500} c="accent.7">
                Recommended: {reason.toLowerCase()}
              </Text>
            </>
          )}
        </Stack>
      </Group>
    </Radio.Card>
  );
}
