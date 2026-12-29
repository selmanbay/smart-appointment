import { Skeleton, Stack, Text } from '@mantine/core';
import type { Slot } from '../../api/types';
import { formatDay, formatWorkingPeriods } from '../format';
import { SlotList } from './SlotList';
import { useDayTimes, type DayTimesRequest } from './useDayTimes';

interface DayTimesProps extends DayTimesRequest {
  onSelect: (slot: Slot) => void;
}

/** When the person works on the day, and the times still free. */
export function DayTimes({ onSelect, ...request }: Readonly<DayTimesProps>): React.JSX.Element {
  const { slots, workingHours, isLoading, isError } = useDayTimes(request);
  const { day } = request;
  if (isError) {
    return <Text c="red">Free times could not be loaded. Try again in a moment.</Text>;
  }
  if (isLoading) {
    return <Skeleton h={200} aria-label="Loading free times" />;
  }
  if (workingHours === null) {
    return <Text>Not working on {formatDay(day)}. Choose another day.</Text>;
  }
  return (
    <Stack gap="lg">
      {workingHours !== undefined && (
        <Text>
          <Text span c="dimmed">
            Working hours:
          </Text>{' '}
          {formatWorkingPeriods(workingHours).join(', ')}
        </Text>
      )}
      {slots.length === 0 ? (
        <Text>No free times on {formatDay(day)}. Choose another day.</Text>
      ) : (
        <SlotList slots={slots} onSelect={onSelect} />
      )}
    </Stack>
  );
}
