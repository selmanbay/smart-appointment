import { Button, ColorInput, Group, Modal, Stack, TextInput } from '@mantine/core';
import { notifications } from '@mantine/notifications';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useState, type ChangeEvent, type SyntheticEvent } from 'react';
import { createOrganization, updateOrganization } from '../../api/organizationsApi';
import type { CreateOrganizationRequest } from '../../api/types';

const BRAND_SWATCHES = ['#1f6b52', '#1d4e89', '#3b5266', '#8b2c40', '#9a5b13', '#5c3b73'];
const DEFAULT_BRAND_COLOR = '#1f6b52';

interface OrganizationDraft {
  name: string;
  address: string;
  timezone: string;
  ownerName: string;
  ownerEmail: string;
  brandColor: string;
}

const INITIAL_DRAFT: OrganizationDraft = {
  name: '',
  address: '',
  timezone: 'Europe/Istanbul',
  ownerName: '',
  ownerEmail: '',
  brandColor: DEFAULT_BRAND_COLOR,
};

interface CreatePayload {
  request: CreateOrganizationRequest;
  brandColor: string;
}

export function CreateOrganizationModal({
  isOpen,
  onClose,
}: Readonly<{ isOpen: boolean; onClose: () => void }>): React.JSX.Element {
  const queryClient = useQueryClient();
  const createMutation = useMutation({
    mutationFn: async ({ request, brandColor }: CreatePayload) => {
      const created = await createOrganization(request);
      return updateOrganization(created.organizationId, {
        terminology: { ...created.terminology, brandColor },
      });
    },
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
        onSubmit={(payload) => {
          createMutation.mutate(payload);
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
  onSubmit: (payload: CreatePayload) => void;
}>): React.JSX.Element {
  const [draft, setDraft] = useState<OrganizationDraft>(INITIAL_DRAFT);
  const setField = (field: keyof OrganizationDraft) => (event: ChangeEvent<HTMLInputElement>) => {
    const value = event.currentTarget.value;
    setDraft((current) => ({ ...current, [field]: value }));
  };

  const handleSubmit = (event: SyntheticEvent<HTMLFormElement>): void => {
    event.preventDefault();
    onSubmit({
      request: {
        name: draft.name.trim(),
        address: draft.address.trim() === '' ? undefined : draft.address.trim(),
        timezone: draft.timezone.trim(),
        owner: { fullName: draft.ownerName.trim(), email: draft.ownerEmail.trim() },
      },
      brandColor: draft.brandColor,
    });
  };

  return (
    <form onSubmit={handleSubmit}>
      <OrganizationFormFields
        draft={draft}
        isPending={isPending}
        onField={setField}
        onColorChange={(brandColor) => {
          setDraft((current) => ({ ...current, brandColor }));
        }}
        onClose={onClose}
      />
    </form>
  );
}

function OrganizationFormFields({
  draft,
  isPending,
  onField,
  onColorChange,
  onClose,
}: Readonly<{
  draft: OrganizationDraft;
  isPending: boolean;
  onField: (field: keyof OrganizationDraft) => (event: ChangeEvent<HTMLInputElement>) => void;
  onColorChange: (color: string) => void;
  onClose: () => void;
}>): React.JSX.Element {
  return (
    <Stack gap="sm">
      <TextInput label="Organization name" required value={draft.name} onChange={onField('name')} />
      <TextInput label="Address (optional)" value={draft.address} onChange={onField('address')} />
      <TextInput label="Time zone" required value={draft.timezone} onChange={onField('timezone')} />
      <ColorInput
        label="Accent colour"
        swatches={BRAND_SWATCHES}
        value={draft.brandColor}
        onChange={onColorChange}
      />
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
