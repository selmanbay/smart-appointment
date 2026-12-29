import { notifications } from '@mantine/notifications';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { updateService } from '../../api/catalogApi';
import type { Service } from '../../api/types';
import { ConfirmDialog, type Confirmation } from '../../components/confirm/ConfirmDialog';
import { formatDuration } from '../../components/format';
import { ACTIVITY_STYLE } from '../../components/statusStyle';

interface DeactivateServiceDialogProps {
  organizationId: number;
  service: Service | null;
  onClose: () => void;
}

function describeDeactivation({ name, durationMinutes }: Service): Confirmation {
  return {
    title: `Deactivate ${name}?`,
    subject: formatDuration(durationMinutes),
    before: ACTIVITY_STYLE.active,
    after: ACTIVITY_STYLE.inactive,
    consequence:
      'It leaves this list and cannot be brought back here. Appointments already booked stay.',
    keepLabel: 'Keep active',
    confirmLabel: 'Deactivate',
    isDestructive: true,
  };
}

/** UC-11: asks before a service can no longer be booked. */
export function DeactivateServiceDialog({
  organizationId,
  service,
  onClose,
}: Readonly<DeactivateServiceDialogProps>): React.JSX.Element {
  const queryClient = useQueryClient();
  const deactivateMutation = useMutation({
    mutationFn: ({ serviceId }: Service) => updateService(serviceId, { isActive: false }),
    onSuccess: async (updated) => {
      onClose();
      notifications.show({ title: 'Service deactivated', message: updated.name });
      await queryClient.invalidateQueries({ queryKey: ['services', organizationId] });
    },
    onError: (error) => {
      notifications.show({ color: 'red', title: 'Update failed', message: error.message });
    },
  });

  return (
    <ConfirmDialog
      confirmation={service === null ? null : describeDeactivation(service)}
      isSaving={deactivateMutation.isPending}
      onConfirm={() => {
        if (service !== null) {
          deactivateMutation.mutate(service);
        }
      }}
      onClose={onClose}
    />
  );
}
