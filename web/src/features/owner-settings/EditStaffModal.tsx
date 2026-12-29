import { Button, Group, Modal, NumberInput, Stack, TextInput } from '@mantine/core';
import { notifications } from '@mantine/notifications';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useState, type SyntheticEvent } from 'react';
import { updateStaffMember } from '../../api/catalogApi';
import type { StaffMember, UpdateStaffRequest } from '../../api/types';
import { isPictureAddressValid } from '../../components/picture-address/pictureAddress';
import { PhotoField } from '../../components/profile-photo/PhotoField';

interface EditStaffModalProps {
  organizationId: number;
  member: StaffMember | null;
  onClose: () => void;
}

/** UC-11: the owner changes a staff member's picture, title and capacity. */
export function EditStaffModal({
  organizationId,
  member,
  onClose,
}: Readonly<EditStaffModalProps>): React.JSX.Element {
  const queryClient = useQueryClient();
  const saveMutation = useMutation({
    mutationFn: (request: UpdateStaffRequest) => updateStaffMember(member?.staffId ?? 0, request),
    onSuccess: async (saved) => {
      notifications.show({ title: 'Staff member saved', message: saved.fullName });
      await queryClient.invalidateQueries({ queryKey: ['staff', organizationId] });
      onClose();
    },
    onError: (error) => {
      notifications.show({ color: 'red', title: 'Could not save', message: error.message });
    },
  });
  return (
    <Modal opened={member !== null} onClose={onClose} title={member?.fullName ?? ''} centered>
      {member !== null && (
        <EditStaffForm
          member={member}
          isSaving={saveMutation.isPending}
          onClose={onClose}
          onSubmit={saveMutation.mutate}
        />
      )}
    </Modal>
  );
}

function useStaffDraft(member: StaffMember) {
  const [photoUrl, setPhotoUrl] = useState(member.photoUrl ?? '');
  const [title, setTitle] = useState(member.title ?? '');
  const [capacity, setCapacity] = useState<number | string>(member.capacity);
  const request = { photoUrl, title: title.trim(), capacity: Number(capacity) };
  const isChanged =
    photoUrl !== (member.photoUrl ?? '') ||
    request.title !== (member.title ?? '') ||
    request.capacity !== member.capacity;
  const canSave = isChanged && isPictureAddressValid(photoUrl) && request.capacity >= 1;
  return { photoUrl, setPhotoUrl, title, setTitle, capacity, setCapacity, request, canSave };
}

interface EditStaffFormProps {
  member: StaffMember;
  isSaving: boolean;
  onClose: () => void;
  onSubmit: (request: UpdateStaffRequest) => void;
}

function EditStaffForm({
  member,
  isSaving,
  onClose,
  onSubmit,
}: Readonly<EditStaffFormProps>): React.JSX.Element {
  const draft = useStaffDraft(member);
  const handleSubmit = (event: SyntheticEvent<HTMLFormElement>): void => {
    event.preventDefault();
    onSubmit(draft.request);
  };
  return (
    <form onSubmit={handleSubmit}>
      <Stack gap="md">
        <PhotoField photoUrl={draft.photoUrl} onChange={draft.setPhotoUrl} />
        <TextInput
          label="Title"
          maxLength={100}
          value={draft.title}
          onChange={(event) => {
            draft.setTitle(event.currentTarget.value);
          }}
        />
        <NumberInput
          label="Capacity"
          min={1}
          allowDecimal={false}
          value={draft.capacity}
          onChange={draft.setCapacity}
        />
        <Group justify="flex-end" pt="xs">
          <Button variant="default" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" disabled={!draft.canSave} loading={isSaving}>
            Save
          </Button>
        </Group>
      </Stack>
    </form>
  );
}
