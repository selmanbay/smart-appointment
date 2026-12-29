import { notifications } from '@mantine/notifications';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { updateStaffMember } from '../../api/catalogApi';
import type { StaffMember } from '../../api/types';
import { ConfirmDialog, type Confirmation } from '../../components/confirm/ConfirmDialog';
import { ACTIVITY_STYLE } from '../../components/statusStyle';

interface ToggleStaffDialogProps {
  organizationId: number;
  member: StaffMember | null;
  onClose: () => void;
}

function describeToggle({ fullName, title, isActive }: StaffMember): Confirmation {
  if (isActive) {
    return {
      title: `Deactivate ${fullName}?`,
      subject: title ?? 'Staff',
      before: ACTIVITY_STYLE.active,
      after: ACTIVITY_STYLE.inactive,
      consequence: 'No new bookings. Appointments already booked stay.',
      keepLabel: 'Keep active',
      confirmLabel: 'Deactivate',
      isDestructive: true,
    };
  }
  return {
    title: `Activate ${fullName}?`,
    subject: title ?? 'Staff',
    before: ACTIVITY_STYLE.inactive,
    after: ACTIVITY_STYLE.active,
    keepLabel: 'Keep inactive',
    confirmLabel: 'Activate',
    isDestructive: false,
  };
}

/** UC-11: asks before a staff member stops or starts taking bookings. */
export function ToggleStaffDialog({
  organizationId,
  member,
  onClose,
}: Readonly<ToggleStaffDialogProps>): React.JSX.Element {
  const queryClient = useQueryClient();
  const toggleMutation = useMutation({
    mutationFn: ({ staffId, isActive }: StaffMember) =>
      updateStaffMember(staffId, { isActive: !isActive }),
    onSuccess: async (updated) => {
      onClose();
      notifications.show({
        title: updated.isActive ? 'Staff activated' : 'Staff deactivated',
        message: updated.fullName,
      });
      await queryClient.invalidateQueries({ queryKey: ['staff', organizationId] });
    },
    onError: (error) => {
      notifications.show({ color: 'red', title: 'Update failed', message: error.message });
    },
  });

  return (
    <ConfirmDialog
      confirmation={member === null ? null : describeToggle(member)}
      isSaving={toggleMutation.isPending}
      onConfirm={() => {
        if (member !== null) {
          toggleMutation.mutate(member);
        }
      }}
      onClose={onClose}
    />
  );
}
