import { notifications } from '@mantine/notifications';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { cancelAppointment } from '../../api/appointmentsApi';
import type { Appointment } from '../../api/types';
import { ConfirmDialog, type Confirmation } from '../../components/confirm/ConfirmDialog';
import { formatDay, formatTimeRange } from '../../components/format';
import { STATUS_STYLE } from '../../components/statusStyle';

function describeCancellation(appointment: Appointment): Confirmation {
  const { customerName, serviceName, staffName, start, end, status } = appointment;
  return {
    title: `Cancel the appointment of ${customerName}?`,
    subject: `${serviceName} with ${staffName}, ${formatDay(start)}, ${formatTimeRange(start, end)}`,
    before: STATUS_STYLE[status],
    after: STATUS_STYLE.CANCELLED,
    consequence: `${customerName} gets an e-mail about it.`,
    keepLabel: 'Keep appointment',
    confirmLabel: 'Cancel appointment',
    isDestructive: true,
  };
}

function useOwnerCancelMutation(onDone: () => void) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (appointmentId: number) => cancelAppointment(appointmentId, 'Cancelled by owner'),
    onSuccess: async () => {
      onDone();
      notifications.show({
        title: 'Appointment cancelled',
        message: 'The customer has been notified by e-mail.',
      });
      await queryClient.invalidateQueries({ queryKey: ['team-schedule'] });
    },
    onError: (error) => {
      notifications.show({ color: 'red', title: 'Could not cancel', message: error.message });
    },
  });
}

/** UC-14: asks before the owner cancels a customer's appointment. */
export function OwnerCancelDialog({
  appointment,
  onClose,
}: Readonly<{ appointment: Appointment | null; onClose: () => void }>): React.JSX.Element {
  const cancelMutation = useOwnerCancelMutation(onClose);
  return (
    <ConfirmDialog
      confirmation={appointment === null ? null : describeCancellation(appointment)}
      isSaving={cancelMutation.isPending}
      onConfirm={() => {
        if (appointment !== null) {
          cancelMutation.mutate(appointment.appointmentId);
        }
      }}
      onClose={onClose}
    />
  );
}
