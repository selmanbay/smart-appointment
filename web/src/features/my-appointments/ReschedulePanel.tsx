import { Badge, Button, Chip, Divider, Group, Radio, SimpleGrid, Stack, Text } from '@mantine/core';
import { useQuery } from '@tanstack/react-query';
import dayjs from 'dayjs';
import { useState } from 'react';
import { listSlots, listStaffOptions } from '../../api/appointmentsApi';
import type { Appointment, RescheduleRequest, Slot, StaffOption } from '../../api/types';
import { firstWorkingDay, upcomingWorkingDays } from '../../api/workingDays';
import { formatDay, formatMinutes, formatTime } from '../../components/format';

interface ReschedulePanelProps {
  appointment: Appointment;
  isSaving: boolean;
  onConfirm: (request: RescheduleRequest) => void;
  onClose: () => void;
}

function useRescheduleChoices(appointment: Appointment) {
  const [day, setDay] = useState(firstWorkingDay);
  const [staffId, setStaffId] = useState<number | null>(appointment.staffId ?? null);
  const [slotStart, setSlotStart] = useState<string | null>(null);
  const serviceId = appointment.serviceId ?? 1;

  const staffOptions = useQuery({
    queryKey: ['reschedule-staff', serviceId, day],
    queryFn: () => listStaffOptions(serviceId, day),
  });
  const recommended = staffOptions.data?.find((staff) => staff.isRecommended)?.staffId ?? null;
  const chosenStaffId = staffId ?? recommended;
  const slots = useQuery({
    queryKey: ['reschedule-slots', chosenStaffId, serviceId, day],
    queryFn: () => listSlots(chosenStaffId ?? 0, serviceId, day),
    enabled: chosenStaffId !== null,
  });

  return {
    day,
    chooseDay: (nextDay: string) => {
      setDay(nextDay);
      setSlotStart(null);
    },
    chosenStaffId,
    chooseStaff: (nextStaffId: number) => {
      setStaffId(nextStaffId);
      setSlotStart(null);
    },
    slotStart,
    setSlotStart,
    options: staffOptions.data ?? [],
    slots: slots.data ?? [],
  };
}

/** UC-4: inline rescheduling flow matching the mobile prototype (Figure 2). */
export function ReschedulePanel({
  appointment,
  isSaving,
  onConfirm,
  onClose,
}: Readonly<ReschedulePanelProps>): React.JSX.Element {
  const days = upcomingWorkingDays();
  const state = useRescheduleChoices(appointment);
  const chosenSlot = state.slots.find((slot) => slot.start === state.slotStart);
  const canConfirm = state.chosenStaffId !== null && state.slotStart !== null;

  return (
    <Stack gap="md" pt="xs">
      <Divider />
      <Group justify="space-between" align="center">
        <Text fw={600}>Find a new time</Text>
        <Badge color="accent" variant="light">
          RESCHEDULING
        </Badge>
      </Group>
      <RescheduleDayRow days={days} selectedDay={state.day} onSelect={state.chooseDay} />
      <RescheduleStaffList
        options={state.options}
        selectedStaffId={state.chosenStaffId}
        onSelect={state.chooseStaff}
      />
      <RescheduleSlotGrid
        slots={state.slots}
        selectedStart={state.slotStart}
        onSelect={state.setSlotStart}
      />
      <RescheduleFooter
        estimatedWaitMinutes={chosenSlot?.estimatedWaitMinutes}
        canConfirm={canConfirm}
        isSaving={isSaving}
        onClose={onClose}
        onConfirm={() => {
          if (state.chosenStaffId !== null && state.slotStart !== null) {
            onConfirm({ staffId: state.chosenStaffId, start: state.slotStart });
          }
        }}
      />
    </Stack>
  );
}

function RescheduleFooter({
  estimatedWaitMinutes,
  canConfirm,
  isSaving,
  onClose,
  onConfirm,
}: Readonly<{
  estimatedWaitMinutes?: number;
  canConfirm: boolean;
  isSaving: boolean;
  onClose: () => void;
  onConfirm: () => void;
}>): React.JSX.Element {
  return (
    <Stack gap="sm">
      {estimatedWaitMinutes !== undefined && (
        <Group justify="space-between">
          <Text size="sm" c="dimmed">
            Updated estimated wait
          </Text>
          <Text size="sm" fw={600} c="accent.7">
            {formatMinutes(estimatedWaitMinutes)}
          </Text>
        </Group>
      )}
      <Group justify="space-between" wrap="wrap" gap="sm">
        <Text size="xs" c="dimmed">
          Your current appointment stays until you confirm.
        </Text>
        <Group gap="sm">
          <Button variant="default" size="sm" onClick={onClose}>
            Cancel
          </Button>
          <Button size="sm" disabled={!canConfirm} loading={isSaving} onClick={onConfirm}>
            Confirm new time
          </Button>
        </Group>
      </Group>
    </Stack>
  );
}

function RescheduleDayRow({
  days,
  selectedDay,
  onSelect,
}: Readonly<{
  days: string[];
  selectedDay: string;
  onSelect: (day: string) => void;
}>): React.JSX.Element {
  return (
    <Chip.Group multiple={false} value={selectedDay} onChange={onSelect}>
      <SimpleGrid cols={{ base: 3, sm: 5 }} spacing="xs">
        {days.slice(0, 5).map((day) => (
          <Chip key={day} value={day} radius="sm" variant="outline">
            {dayjs(day).format('ddd D')}
          </Chip>
        ))}
      </SimpleGrid>
    </Chip.Group>
  );
}

function RescheduleStaffList({
  options,
  selectedStaffId,
  onSelect,
}: Readonly<{
  options: StaffOption[];
  selectedStaffId: number | null;
  onSelect: (staffId: number) => void;
}>): React.JSX.Element {
  if (options.length === 0) {
    return (
      <Text size="sm" c="dimmed">
        No staff available on this day.
      </Text>
    );
  }
  return (
    <Radio.Group
      value={selectedStaffId === null ? null : String(selectedStaffId)}
      onChange={(next) => {
        onSelect(Number(next));
      }}
    >
      <Stack gap="xs">
        {options.map((staff) => (
          <Radio.Card key={staff.staffId} value={String(staff.staffId)} p="sm">
            <Group justify="space-between" wrap="nowrap" gap="sm">
              <Group wrap="nowrap" gap="sm">
                <Radio.Indicator />
                <Stack gap={2}>
                  <Text size="sm" fw={600}>
                    {staff.fullName}
                  </Text>
                  <Text size="xs" c="dimmed">
                    {staff.bookedSlots} of {staff.totalSlots} slots booked
                    {staff.isRecommended ? ' · Recommended' : ''}
                  </Text>
                </Stack>
              </Group>
              <Text size="sm" fw={600}>
                {formatMinutes(staff.estimatedWaitMinutes)}
              </Text>
            </Group>
          </Radio.Card>
        ))}
      </Stack>
    </Radio.Group>
  );
}

function RescheduleSlotGrid({
  slots,
  selectedStart,
  onSelect,
}: Readonly<{
  slots: Slot[];
  selectedStart: string | null;
  onSelect: (start: string) => void;
}>): React.JSX.Element {
  if (slots.length === 0) {
    return (
      <Text size="sm" c="dimmed">
        No free slots on {formatDay(firstWorkingDay())}. Try another date.
      </Text>
    );
  }
  return (
    <Chip.Group multiple={false} value={selectedStart} onChange={onSelect}>
      <SimpleGrid cols={{ base: 3, sm: 4 }} spacing="xs">
        {slots.map((slot) => (
          <Chip key={slot.start} value={slot.start} radius="sm" variant="outline">
            {formatTime(slot.start)}
          </Chip>
        ))}
      </SimpleGrid>
    </Chip.Group>
  );
}
