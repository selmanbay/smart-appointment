import { Button, Flex, Group, SimpleGrid, Skeleton, Stack, Text } from '@mantine/core';
import type { StaffOption } from '../../api/types';
import { formatDay, formatRating, formatTime } from '../../components/format';
import { LabeledValue } from '../../components/LabeledValue';
import { Rows } from '../../components/layout/Rows';
import { ProfilePhoto } from '../../components/profile-photo/ProfilePhoto';
import type { BookingWindow } from '../../components/schedule/useBookingWindow';
import { formatWait } from '../../components/wait/formatWait';
import { useNextFreeStaff } from './useNextFreeStaff';

interface StaffPickerProps {
  serviceId: number;
  bookingWindow: BookingWindow;
  onSelect: (staff: StaffOption) => void;
}

/** Staff in the order of the API, shortest estimated wait first, all with the same facts (UC-18). */
export function StaffPicker({
  serviceId,
  bookingWindow,
  onSelect,
}: Readonly<StaffPickerProps>): React.JSX.Element {
  const { data: staffOptions, isError } = useNextFreeStaff(serviceId, bookingWindow);
  if (isError) {
    return <Text c="red">Staff could not be loaded. Try again in a moment.</Text>;
  }
  if (staffOptions === undefined) {
    return <Skeleton h={200} aria-label="Loading staff" />;
  }
  if (staffOptions.length === 0) {
    return <Text>Nobody provides this service at the moment.</Text>;
  }
  return (
    <Rows>
      {staffOptions.map((staff) => (
        <StaffRow key={staff.staffId} staff={staff} onSelect={onSelect} />
      ))}
    </Rows>
  );
}

function StaffRow({
  staff,
  onSelect,
}: Readonly<{ staff: StaffOption; onSelect: (staff: StaffOption) => void }>): React.JSX.Element {
  return (
    <Flex
      direction={{ base: 'column', md: 'row' }}
      align={{ base: 'stretch', md: 'center' }}
      gap="md"
      role="group"
      aria-label={staff.fullName}
    >
      <Group wrap="nowrap" gap="md" flex={1} miw={0}>
        <ProfilePhoto photoUrl={staff.photoUrl} size={80} />
        <Stack gap={0} miw={0}>
          <Text size="lg" fw={600} lh={1.35}>
            {staff.fullName}
          </Text>
          <Text c="dimmed">{staff.title}</Text>
        </Stack>
      </Group>
      <StaffFacts staff={staff} />
      <Button
        variant="default"
        aria-label={`Select ${staff.fullName}`}
        onClick={() => {
          onSelect(staff);
        }}
      >
        Select
      </Button>
    </Flex>
  );
}

function StaffFacts({ staff }: Readonly<{ staff: StaffOption }>): React.JSX.Element {
  const { nextFreeTime, meanRating } = staff;
  const hasFreeTime = nextFreeTime !== '';
  return (
    <SimpleGrid cols={{ base: 2, xs: 3 }} spacing="md" w={{ base: '100%', md: 440 }}>
      <LabeledValue
        label="Estimated wait"
        value={hasFreeTime ? formatWait(staff.estimatedWaitMinutes) : 'None'}
      />
      <LabeledValue
        label="Next free time"
        value={
          hasFreeTime ? `${formatDay(nextFreeTime)}, ${formatTime(nextFreeTime)}` : 'Not this week'
        }
      />
      <LabeledValue
        label="Rating"
        value={meanRating === null ? 'Not rated' : formatRating(meanRating)}
      />
    </SimpleGrid>
  );
}
