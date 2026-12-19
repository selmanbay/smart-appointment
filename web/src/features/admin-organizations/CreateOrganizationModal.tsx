import { Button, Group, Modal, Stack, TextInput } from '@mantine/core';
import { notifications } from '@mantine/notifications';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useState, type ChangeEvent, type SyntheticEvent } from 'react';
import { createOrganization } from '../../api/organizationsApi';
import type { CreateOrganizationRequest } from '../../api/types';

interface OrganizationDraft {
  name: string;
  address: string;
  timezone: string;
  ownerName: string;
  ownerEmail: string;
}

const INITIAL_DRAFT: OrganizationDraft = {
  name: '',
  address: '',
  timezone: 'Europe/Istanbul',
  ownerName: '',
  ownerEmail: '',
};

export function CreateOrganizationModal({
  isOpen,
  onClose,
}: Readonly<{ isOpen: boolean; onClose: () => void }>): React.JSX.Element {
  const queryClient = useQueryClient();
  const createMutation = useMutation({
    mutationFn: (request: CreateOrganizationRequest) => createOrganization(request),
    onSuccess: async (created) => {
      notifications.show({
        title: 'Organization created',
        message: `${created.name} added and an invitation e-mail was sent to the owner.`,
      });
      await queryClient.invalidateQueries({ queryKey: ['organizations'] });
      onClose();
    },
    onError: (error) => {
      notifications.show({ color: 'red', title: 'Could not create', message: error.message });
    },
  });

  return (
    <Modal opened={isOpen} onClose={onClose} title="Add organization" centered>
      <CreateOrganizationForm
        isPending={createMutation.isPending}
        onClose={onClose}
        onSubmit={(request) => {
          createMutation.mutate(request);
        }}
      />
    </Modal>
  );
}

function CreateOrganizationForm({
  isPending,
  onClose,
  onSubmit,
}: Readonly<{
  isPending: boolean;
  onClose: () => void;
  onSubmit: (request: CreateOrganizationRequest) => void;
}>): React.JSX.Element {
  const [draft, setDraft] = useState<OrganizationDraft>(INITIAL_DRAFT);
  const setField = (field: keyof OrganizationDraft) => (event: ChangeEvent<HTMLInputElement>) => {
    setDraft((current) => ({ ...current, [field]: event.currentTarget.value }));
  };

  const handleSubmit = (event: SyntheticEvent<HTMLFormElement>): void => {
    event.preventDefault();
    onSubmit({
      name: draft.name.trim(),
      address: draft.address.trim() === '' ? undefined : draft.address.trim(),
      timezone: draft.timezone.trim(),
      owner: { fullName: draft.ownerName.trim(), email: draft.ownerEmail.trim() },
    });
  };

  return (
    <form onSubmit={handleSubmit}>
      <OrganizationFormFields
        draft={draft}
        isPending={isPending}
        onField={setField}
        onClose={onClose}
      />
    </form>
  );
}

function OrganizationFormFields({
  draft,
  isPending,
  onField,
  onClose,
}: Readonly<{
  draft: OrganizationDraft;
  isPending: boolean;
  onField: (field: keyof OrganizationDraft) => (event: ChangeEvent<HTMLInputElement>) => void;
  onClose: () => void;
}>): React.JSX.Element {
  return (
    <Stack gap="sm">
      <TextInput label="Organization name" required value={draft.name} onChange={onField('name')} />
      <TextInput label="Address (optional)" value={draft.address} onChange={onField('address')} />
      <TextInput label="Time zone" required value={draft.timezone} onChange={onField('timezone')} />
      <TextInput
        label="Owner full name"
        required
        value={draft.ownerName}
        onChange={onField('ownerName')}
      />
      <TextInput
        label="Owner e-mail"
        type="email"
        required
        value={draft.ownerEmail}
        onChange={onField('ownerEmail')}
      />
      <Group justify="flex-end" pt="xs">
        <Button variant="default" onClick={onClose}>
          Cancel
        </Button>
        <Button type="submit" loading={isPending}>
          Create organization
        </Button>
      </Group>
    </Stack>
  );
}
