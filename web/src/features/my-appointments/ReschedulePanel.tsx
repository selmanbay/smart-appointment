import { Button, Select, Stack } from '@mantine/core';
import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { listStaffOptions } from '../../api/appointmentsApi';
import type { Appointment, RescheduleRequest, Slot } from '../../api/types';
import { formatDay, formatTimeRange } from '../../components/format';
import { LabeledValue } from '../../components/LabeledValue';
import { DayPicker } from '../../components/schedule/DayPicker';
import { DayTimes } from '../../components/schedule/DayTimes';
import { useBookingWindow } from '../../components/schedule/useBookingWindow';
import { ChoiceStep } from '../../components/steps/ChoiceStep';
import { formatWait } from '../../components/wait/formatWait';

interface ReschedulePanelProps {
  appointment: Appointment;
  isSaving: boolean;
  onConfirm: (request: RescheduleRequest) => void;
  onClose: () => void;
}

interface NewTime {
  staffId: number;
  staffName: string;
  slot: Slot;
}

/** UC-4: the new day, then the time, then the confirmation. */
export function ReschedulePanel({
  appointment,
  isSaving,
  onConfirm,
  onClose,
}: Readonly<ReschedulePanelProps>): React.JSX.Element {
  const bookingWindow = useBookingWindow(appointment.serviceId ?? null);
  const [day, setDay] = useState<string | null>(null);
  const [newTime, setNewTime] = useState<NewTime | null>(null);
  return (
    <Stack gap="sm">
      <ChoiceStep
        stepNumber={1}
        title="New day"
        choice={day === null ? null : formatDay(day)}
        onChange={() => {
          setDay(null);
          setNewTime(null);
        }}
      >
        <DayPicker value={day} bookingWindow={bookingWindow} onChange={setDay} />
      </ChoiceStep>
      {day !== null && (
        <ChoiceStep
          stepNumber={2}
          title="New time"
          choice={newTime && describeTime(newTime)}
          onChange={() => {
            setNewTime(null);
          }}
        >
          <TimeChoice appointment={appointment} day={day} onChoose={setNewTime} />
        </ChoiceStep>
      )}
      {newTime !== null && (
        <ChoiceStep stepNumber={3} title="Confirm" choice={null}>
          <MoveConfirmation newTime={newTime} isSaving={isSaving} onConfirm={onConfirm} />
        </ChoiceStep>
      )}
      <Button variant="subtle" w="fit-content" disabled={isSaving} onClick={onClose}>
        Keep current time
      </Button>
    </Stack>
  );
}

function describeTime({ staffName, slot }: NewTime): string {
  return `${formatTimeRange(slot.start, slot.end)} with ${staffName}`;
}

/** The same person as before unless another one is picked. */
function TimeChoice({
  appointment,
  day,
  onChoose,
}: Readonly<{
  appointment: Appointment;
  day: string;
  onChoose: (newTime: NewTime) => void;
}>): React.JSX.Element {
  const serviceId = appointment.serviceId ?? 0;
  const [staffId, setStaffId] = useState(appointment.staffId ?? 0);
  const { data: staffOptions = [] } = useQuery({
    queryKey: ['staff-options', serviceId, day],
    queryFn: () => listStaffOptions(serviceId, day),
  });
  const names = new Map([
    [appointment.staffId ?? 0, appointment.staffName],
    ...staffOptions.map((staff) => [staff.staffId, staff.fullName] as const),
  ]);
  return (
    <>
      <Select
        label="Staff"
        maw={320}
        allowDeselect={false}
        data={[...names].map(([id, fullName]) => ({ value: String(id), label: fullName }))}
        value={String(staffId)}
        onChange={(value) => {
          setStaffId(Number(value));
        }}
      />
      <DayTimes
        serviceId={serviceId}
        staffId={staffId}
        day={day}
        onSelect={(slot) => {
          onChoose({ staffId, staffName: names.get(staffId) ?? '', slot });
        }}
      />
    </>
  );
}

function MoveConfirmation({
  newTime: { staffId, slot },
  isSaving,
  onConfirm,
}: Readonly<
  Pick<ReschedulePanelProps, 'isSaving' | 'onConfirm'> & { newTime: NewTime }
>): React.JSX.Element {
  return (
    <Stack gap="lg" align="flex-start">
      <LabeledValue
        label="Estimated wait"
        value={formatWait(slot.estimatedWaitMinutes ?? null)}
        size="lg"
      />
      <Button
        size="lg"
        loading={isSaving}
        onClick={() => {
          onConfirm({ staffId, start: slot.start });
        }}
      >
        Move appointment
      </Button>
    </Stack>
  );
}
