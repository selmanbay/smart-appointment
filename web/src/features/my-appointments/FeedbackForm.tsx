import { Button, Group, Modal, Rating, Stack, Text, Textarea } from '@mantine/core';
import { useState } from 'react';
import type { Appointment, FeedbackRequest } from '../../api/types';
import { formatDay } from '../../components/format';

const MAX_COMMENT_LENGTH = 1000;

interface FeedbackFormProps {
  appointment: Appointment | null;
  isSaving: boolean;
  onSubmit: (request: FeedbackRequest) => void;
  onClose: () => void;
}

/** UC-7: rate a completed appointment from 1 to 5 stars, with an optional comment. */
export function FeedbackForm({
  appointment,
  isSaving,
  onSubmit,
  onClose,
}: Readonly<FeedbackFormProps>): React.JSX.Element {
  const [rating, setRating] = useState(0);
  const [comment, setComment] = useState('');
  const close = (): void => {
    setRating(0);
    setComment('');
    onClose();
  };
  return (
    <Modal opened={appointment !== null} onClose={close} title="Rate your appointment">
      {appointment !== null && (
        <Stack gap="md">
          <Text size="sm" c="dimmed">
            {appointment.serviceName} with {appointment.staffName}, {formatDay(appointment.start)}
          </Text>
          <Stack gap="xs">
            <Text size="sm" fw={600} id="rating-label">
              Rating
            </Text>
            <Rating value={rating} onChange={setRating} size="lg" aria-labelledby="rating-label" />
          </Stack>
          <CommentField comment={comment} onChange={setComment} />
          <Group justify="flex-end" gap="sm">
            <Button variant="default" onClick={close}>
              Not now
            </Button>
            <Button
              disabled={rating === 0}
              loading={isSaving}
              onClick={() => {
                onSubmit({ rating, comment });
              }}
            >
              Send rating
            </Button>
          </Group>
        </Stack>
      )}
    </Modal>
  );
}

function CommentField({
  comment,
  onChange,
}: Readonly<{ comment: string; onChange: (comment: string) => void }>): React.JSX.Element {
  return (
    <Textarea
      label="Comment (optional)"
      description="Your comment is shared with the organization."
      value={comment}
      maxLength={MAX_COMMENT_LENGTH}
      rows={4}
      onChange={(event) => {
        onChange(event.currentTarget.value);
      }}
    />
  );
}
