import { Button, Group, Modal, Stack, Text, Textarea } from '@mantine/core';
import { useState } from 'react';
import type { Appointment } from '../../api/types';
import { formatDay, formatTimeRange } from '../../components/format';

interface CancelDialogProps {
  appointment: Appointment | null;
  isSaving: boolean;
  onConfirm: (reason: string) => void;
  onClose: () => void;
}

/** UC-5: confirmation modal before cancelling an appointment. */
export function CancelDialog({
  appointment,
  isSaving,
  onConfirm,
  onClose,
}: Readonly<CancelDialogProps>): React.JSX.Element {
  const [reason, setReason] = useState('');

  return (
    <Modal opened={appointment !== null} onClose={onClose} title="Cancel appointment" centered>
      {appointment !== null && (
        <Stack gap="md">
          <Text size="sm">
            Cancel {appointment.serviceName} with {appointment.staffName} on{' '}
            {formatDay(appointment.start)} ({formatTimeRange(appointment.start, appointment.end)})?
          </Text>
          <Textarea
            label="Reason (optional)"
            placeholder="Share a short note if needed"
            maxLength={500}
            rows={2}
            value={reason}
            onChange={(event) => {
              setReason(event.currentTarget.value);
            }}
          />
          <Group justify="flex-end" gap="sm">
            <Button variant="default" onClick={onClose} data-autofocus>
              Keep appointment
            </Button>
            <Button
              color="red"
              loading={isSaving}
              onClick={() => {
                onConfirm(reason);
              }}
            >
              Cancel appointment
            </Button>
          </Group>
        </Stack>
      )}
    </Modal>
  );
}
