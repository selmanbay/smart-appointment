import type { Appointment, AppointmentStatus } from '../../api/types';
import { ConfirmDialog, type Confirmation } from '../../components/confirm/ConfirmDialog';
import { formatTimeRange } from '../../components/format';
import { STATUS_STYLE } from '../../components/statusStyle';

/** The changes staff record; cancelling has its own screens (UC-5). */
export type RecordedStatus = Exclude<AppointmentStatus, 'BOOKED' | 'CANCELLED'>;

export interface PendingStatus {
  appointment: Appointment;
  status: RecordedStatus;
}

interface StatusDialogProps {
  pending: PendingStatus | null;
  isSaving: boolean;
  onConfirm: () => void;
  onClose: () => void;
}

interface StatusQuestion extends Pick<
  Confirmation,
  'keepLabel' | 'confirmLabel' | 'consequence' | 'isDestructive'
> {
  askAbout: (customerName: string) => string;
}

const QUESTIONS: Record<RecordedStatus, StatusQuestion> = {
  CHECKED_IN: {
    askAbout: (customerName) => `Check in ${customerName}?`,
    keepLabel: 'Not yet',
    confirmLabel: 'Check in',
    isDestructive: false,
  },
  IN_SERVICE: {
    askAbout: (customerName) => `Start with ${customerName}?`,
    keepLabel: 'Not yet',
    confirmLabel: 'Start service',
    isDestructive: false,
  },
  COMPLETED: {
    askAbout: (customerName) => `Finished with ${customerName}?`,
    consequence: 'This cannot be undone.',
    keepLabel: 'Not yet',
    confirmLabel: 'Complete',
    isDestructive: false,
  },
  NO_SHOW: {
    askAbout: (customerName) => `Mark ${customerName} as a no-show?`,
    consequence: 'This cannot be undone.',
    keepLabel: 'Keep booked',
    confirmLabel: 'Mark no-show',
    isDestructive: true,
  },
};

function describePending({ appointment, status }: PendingStatus): Confirmation {
  const { askAbout, ...question } = QUESTIONS[status];
  return {
    ...question,
    title: askAbout(appointment.customerName),
    subject: `${appointment.serviceName}, ${formatTimeRange(appointment.start, appointment.end)}`,
    before: STATUS_STYLE[appointment.status],
    after: STATUS_STYLE[status],
  };
}

/** UC-8: asks before a status is recorded, because SRS 2.5 has no way back. */
export function StatusDialog({
  pending,
  isSaving,
  onConfirm,
  onClose,
}: Readonly<StatusDialogProps>): React.JSX.Element {
  return (
    <ConfirmDialog
      confirmation={pending === null ? null : describePending(pending)}
      isSaving={isSaving}
      onConfirm={onConfirm}
      onClose={onClose}
    />
  );
}
