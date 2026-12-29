import { Button, Group } from '@mantine/core';
import { notifications } from '@mantine/notifications';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { updateService } from '../../api/catalogApi';
import type { DurationSuggestion } from '../../api/types';
import { ConfirmDialog, type Confirmation } from '../../components/confirm/ConfirmDialog';
import { formatMinutes } from '../../components/format';

interface ChangeDurationDialogProps {
  organizationId: number;
  suggestion: DurationSuggestion | null;
  onClose: () => void;
}

function describeChange({ serviceName, current, suggested }: DurationSuggestion): Confirmation {
  const currentDuration = formatMinutes(current.durationMinutes);
  const suggestedDuration = formatMinutes(suggested.durationMinutes);
  return {
    title: `Change ${serviceName} to ${suggestedDuration}?`,
    before: { label: currentDuration, color: 'orange' },
    after: { label: suggestedDuration, color: 'accent' },
    consequence: 'Appointments already booked keep their time.',
    keepLabel: `Keep ${currentDuration}`,
    confirmLabel: `Change to ${suggestedDuration}`,
    isDestructive: false,
  };
}

interface DurationChange {
  serviceId: number;
  durationMinutes: number;
}

/** Long enough to read the message and change one's mind. */
const UNDO_TIME_MS = 12_000;

const CHANGED_NOTIFICATION = 'duration-changed';

function useDurationChange(organizationId: number) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ serviceId, durationMinutes }: DurationChange) =>
      updateService(serviceId, { expectedDurationMinutes: durationMinutes }),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['duration-suggestions', organizationId] });
      await queryClient.invalidateQueries({ queryKey: ['services', organizationId] });
    },
    onError: (error) => {
      notifications.show({ color: 'red', title: 'Update failed', message: error.message });
    },
  });
}

function notifyChanged({ serviceName, suggested }: DurationSuggestion, onUndo: () => void): void {
  notifications.show({
    id: CHANGED_NOTIFICATION,
    title: serviceName,
    autoClose: UNDO_TIME_MS,
    message: (
      <Group justify="space-between" wrap="nowrap">
        {`New appointments take ${formatMinutes(suggested.durationMinutes)}.`}
        <Button
          size="xs"
          variant="default"
          onClick={() => {
            notifications.hide(CHANGED_NOTIFICATION);
            onUndo();
          }}
        >
          Undo
        </Button>
      </Group>
    ),
  });
}

/** UC-12: the owner decides; accepting changes the duration that new slots are made of. */
export function ChangeDurationDialog({
  organizationId,
  suggestion,
  onClose,
}: Readonly<ChangeDurationDialogProps>): React.JSX.Element {
  const acceptance = useDurationChange(organizationId);
  const undo = useDurationChange(organizationId);

  const accept = (accepted: DurationSuggestion): void => {
    const { serviceId, current, suggested } = accepted;
    acceptance.mutate(
      { serviceId, durationMinutes: suggested.durationMinutes },
      {
        onSuccess: () => {
          onClose();
          notifyChanged(accepted, () => {
            undo.mutate({ serviceId, durationMinutes: current.durationMinutes });
          });
        },
      },
    );
  };

  return (
    <ConfirmDialog
      confirmation={suggestion === null ? null : describeChange(suggestion)}
      isSaving={acceptance.isPending}
      onConfirm={() => {
        if (suggestion !== null) {
          accept(suggestion);
        }
      }}
      onClose={onClose}
    />
  );
}
