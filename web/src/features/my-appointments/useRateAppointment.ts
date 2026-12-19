import { notifications } from '@mantine/notifications';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { submitFeedback } from '../../api/feedbackApi';
import type { Appointment, FeedbackRequest } from '../../api/types';

export interface RateAppointment {
  target: Appointment | null;
  isSaving: boolean;
  open: (appointment: Appointment) => void;
  close: () => void;
  submit: (request: FeedbackRequest) => void;
}

/** UC-7: which appointment is being rated and the call that saves the rating. */
export function useRateAppointment(): RateAppointment {
  const queryClient = useQueryClient();
  const [target, setTarget] = useState<Appointment | null>(null);
  const save = useMutation({
    mutationFn: ({
      appointment,
      request,
    }: {
      appointment: Appointment;
      request: FeedbackRequest;
    }) => submitFeedback(appointment.appointmentId, request),
    onSuccess: async () => {
      setTarget(null);
      notifications.show({ title: 'Rating sent', message: 'Thank you for your feedback.' });
      await queryClient.invalidateQueries({ queryKey: ['appointments'] });
    },
    onError: (error) => {
      notifications.show({ color: 'red', title: 'Rating not sent', message: error.message });
    },
  });
  return {
    target,
    isSaving: save.isPending,
    open: setTarget,
    close: () => {
      setTarget(null);
    },
    submit: (request) => {
      if (target !== null) {
        save.mutate({ appointment: target, request });
      }
    },
  };
}
