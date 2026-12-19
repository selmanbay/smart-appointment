import { Button, Group, Select, TextInput } from '@mantine/core';
import { notifications } from '@mantine/notifications';
import { useMutation } from '@tanstack/react-query';
import { useState, type ChangeEvent } from 'react';
import { createScheduleChangeRequest } from '../../api/scheduleApi';
import { Panel } from '../../components/layout/Panel';
import { Section } from '../../components/layout/Section';

const DAY_OPTIONS = [
  { value: '1', label: 'Monday' },
  { value: '2', label: 'Tuesday' },
  { value: '3', label: 'Wednesday' },
  { value: '4', label: 'Thursday' },
  { value: '5', label: 'Friday' },
  { value: '6', label: 'Saturday' },
  { value: '7', label: 'Sunday' },
];

function useSubmitScheduleRequest(staffId: number) {
  return useMutation({
    mutationFn: (payload: { dayOfWeek: number; newStartTime: string; newEndTime: string }) =>
      createScheduleChangeRequest(staffId, payload),
    onSuccess: (created) => {
      notifications.show({
        title: 'Request submitted',
        message: `Waiting for owner approval (${String(created.conflictingAppointmentCount)} conflicting bookings).`,
      });
    },
    onError: (error) => {
      notifications.show({ color: 'red', title: 'Request not sent', message: error.message });
    },
  });
}

export function ScheduleChangeRequestCard({
  staffId,
}: Readonly<{ staffId: number }>): React.JSX.Element {
  const [dayOfWeek, setDayOfWeek] = useState('1');
  const [newStartTime, setNewStartTime] = useState('09:00');
  const [newEndTime, setNewEndTime] = useState('12:00');
  const submitMutation = useSubmitScheduleRequest(staffId);

  const onText = (setter: (value: string) => void) => (event: ChangeEvent<HTMLInputElement>) => {
    setter(event.currentTarget.value);
  };

  return (
    <Section title="Request schedule change">
      <Panel>
        <Group align="flex-end" wrap="wrap" gap="sm">
          <Select
            label="Day"
            w={150}
            data={DAY_OPTIONS}
            value={dayOfWeek}
            onChange={(value) => {
              if (value !== null) {
                setDayOfWeek(value);
              }
            }}
          />
          <TextInput
            label="New start"
            w={110}
            value={newStartTime}
            onChange={onText(setNewStartTime)}
          />
          <TextInput label="New end" w={110} value={newEndTime} onChange={onText(setNewEndTime)} />
          <Button
            loading={submitMutation.isPending}
            onClick={() => {
              submitMutation.mutate({ dayOfWeek: Number(dayOfWeek), newStartTime, newEndTime });
            }}
          >
            Submit request
          </Button>
        </Group>
      </Panel>
    </Section>
  );
}
