import { notifications } from '@mantine/notifications';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { decideScheduleChangeRequest } from '../../api/scheduleApi';
import type { ScheduleChangeRequest } from '../../api/types';
import { ConfirmDialog, type Confirmation } from '../../components/confirm/ConfirmDialog';
import { formatCount } from '../../components/format';
import { formatRequestedShift, REQUEST_STATUS_STYLE } from './scheduleRequestLabels';

export interface PendingDecision {
  request: ScheduleChangeRequest;
  decision: 'APPROVED' | 'REJECTED';
}

function describeCancellations(count: number): string | undefined {
  return count === 0
    ? undefined
    : `${formatCount(count, 'booked appointment')} outside these hours will be cancelled, and the customers get an e-mail.`;
}

function describeDecision({ request, decision }: PendingDecision): Confirmation {
  const isApproval = decision === 'APPROVED';
  const verb = isApproval ? 'Approve' : 'Reject';
  const cancelledCount = isApproval ? request.conflictingAppointmentCount : 0;
  return {
    title: `${verb} the new hours of ${request.staffName}?`,
    subject: formatRequestedShift(request),
    before: REQUEST_STATUS_STYLE.PENDING,
    after: REQUEST_STATUS_STYLE[decision],
    consequence: describeCancellations(cancelledCount),
    keepLabel: 'Decide later',
    confirmLabel: verb,
    isDestructive: !isApproval || cancelledCount > 0,
  };
}

function useDecisionMutation(onDone: () => void) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ request, decision }: PendingDecision) =>
      decideScheduleChangeRequest(request.requestId, decision),
    onSuccess: async (updated) => {
      onDone();
      notifications.show({
        title: updated.status === 'APPROVED' ? 'Request approved' : 'Request rejected',
        message:
          updated.status === 'APPROVED'
            ? 'Working hours updated and affected customers were notified.'
            : 'The current schedule remains unchanged.',
      });
      await queryClient.invalidateQueries({ queryKey: ['schedule-change-requests'] });
    },
    onError: (error) => {
      notifications.show({ color: 'red', title: 'Decision failed', message: error.message });
    },
  });
}

/** UC-10: asks before new working hours are approved or rejected. */
export function DecisionDialog({
  pending,
  onClose,
}: Readonly<{ pending: PendingDecision | null; onClose: () => void }>): React.JSX.Element {
  const decideMutation = useDecisionMutation(onClose);
  return (
    <ConfirmDialog
      confirmation={pending === null ? null : describeDecision(pending)}
      isSaving={decideMutation.isPending}
      onConfirm={() => {
        if (pending !== null) {
          decideMutation.mutate(pending);
        }
      }}
      onClose={onClose}
    />
  );
}
