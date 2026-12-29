import { Textarea } from '@mantine/core';
import { useState } from 'react';
import type { Appointment } from '../../api/types';
import { ConfirmDialog, type Confirmation } from '../../components/confirm/ConfirmDialog';
import { formatDay, formatTimeRange } from '../../components/format';
import { STATUS_STYLE } from '../../components/statusStyle';

interface CancelDialogProps {
  appointment: Appointment | null;
  isSaving: boolean;
  onConfirm: (reason: string) => void;
  onClose: () => void;
}

function describeCancellation(appointment: Appointment): Confirmation {
  const { serviceName, staffName, start, end, status } = appointment;
  return {
    title: `Cancel ${serviceName}?`,
    subject: `${staffName}, ${formatDay(start)}, ${formatTimeRange(start, end)}`,
    before: STATUS_STYLE[status],
    after: STATUS_STYLE.CANCELLED,
    keepLabel: 'Keep appointment',
    confirmLabel: 'Cancel appointment',
    isDestructive: true,
  };
}

/** UC-5: asks before a customer's appointment is cancelled, with room for a reason. */
export function CancelDialog({
  appointment,
  isSaving,
  onConfirm,
  onClose,
}: Readonly<CancelDialogProps>): React.JSX.Element {
  const [reason, setReason] = useState('');

  return (
    <ConfirmDialog
      confirmation={appointment === null ? null : describeCancellation(appointment)}
      isSaving={isSaving}
      onConfirm={() => {
        onConfirm(reason);
      }}
      onClose={onClose}
      onClosed={() => {
        setReason('');
      }}
    >
      <Textarea
        label="Reason (optional)"
        maxLength={500}
        rows={2}
        value={reason}
        onChange={(event) => {
          setReason(event.currentTarget.value);
        }}
      />
    </ConfirmDialog>
  );
}
