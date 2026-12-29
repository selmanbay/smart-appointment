import { Button, Stack } from '@mantine/core';
import { notifications } from '@mantine/notifications';
import { useNavigate } from 'react-router';
import type { BookingRequest, Slot } from '../../api/types';
import { LabeledValue } from '../../components/LabeledValue';
import { formatWait } from '../../components/wait/formatWait';
import type { BookingForm } from './useBookingForm';

interface ConfirmStepProps {
  form: BookingForm;
  request: BookingRequest;
  slot: Slot;
}

/** The choices stand above, closed; what is left is the wait at that time and the booking itself. */
export function ConfirmStep({
  form,
  request,
  slot,
}: Readonly<ConfirmStepProps>): React.JSX.Element {
  const navigate = useNavigate();
  const book = (): void => {
    form.booking.mutate(request, {
      onSuccess: () => {
        notifications.show({
          title: 'Appointment booked',
          message: 'A confirmation e-mail is on its way.',
        });
        void navigate('/appointments', { replace: true });
      },
      onError: (error) => {
        notifications.show({
          color: 'red',
          title: 'Could not book appointment',
          message: error.message,
        });
        form.reopenTime();
      },
    });
  };
  return (
    <Stack gap="lg" align="flex-start">
      <LabeledValue
        label="Estimated wait"
        value={formatWait(slot.estimatedWaitMinutes ?? null)}
        size="lg"
      />
      <Button size="lg" loading={form.booking.isPending} onClick={book}>
        Confirm appointment
      </Button>
    </Stack>
  );
}
