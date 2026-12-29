import { Button, Group, Modal, Stack, TextInput } from '@mantine/core';
import { notifications } from '@mantine/notifications';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useState, type ChangeEvent, type SyntheticEvent } from 'react';
import { createOrganization, updateOrganization } from '../../api/organizationsApi';
import type { CreateOrganizationRequest } from '../../api/types';
import { LogoField } from '../../components/organization-logo/LogoField';
import { isPictureAddressValid } from '../../components/picture-address/pictureAddress';

interface OrganizationDraft {
  name: string;
  address: string;
  timezone: string;
  ownerName: string;
  ownerEmail: string;
  logoUrl: string;
}

const INITIAL_DRAFT: OrganizationDraft = {
  name: '',
  address: '',
  timezone: 'Europe/Istanbul',
  ownerName: '',
  ownerEmail: '',
  logoUrl: '',
};

interface CreatePayload {
  request: CreateOrganizationRequest;
  logoUrl: string;
}

export function CreateOrganizationModal({
  isOpen,
  onClose,
}: Readonly<{ isOpen: boolean; onClose: () => void }>): React.JSX.Element {
  const queryClient = useQueryClient();
  const createMutation = useMutation({
    mutationFn: async ({ request, logoUrl }: CreatePayload) => {
      const created = await createOrganization(request);
      return logoUrl === '' ? created : updateOrganization(created.organizationId, { logoUrl });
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
      logoUrl: draft.logoUrl,
    });
  };

  return (
    <form onSubmit={handleSubmit}>
      <OrganizationFormFields
        draft={draft}
        isPending={isPending}
        onField={setField}
        onLogoChange={(logoUrl) => {
          setDraft((current) => ({ ...current, logoUrl }));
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
  onLogoChange,
  onClose,
}: Readonly<{
  draft: OrganizationDraft;
  isPending: boolean;
  onField: (field: keyof OrganizationDraft) => (event: ChangeEvent<HTMLInputElement>) => void;
  onLogoChange: (logoUrl: string) => void;
  onClose: () => void;
}>): React.JSX.Element {
  return (
    <Stack gap="sm">
      <TextInput label="Organization name" required value={draft.name} onChange={onField('name')} />
      <TextInput label="Address (optional)" value={draft.address} onChange={onField('address')} />
      <TextInput label="Time zone" required value={draft.timezone} onChange={onField('timezone')} />
      <LogoField logoUrl={draft.logoUrl} onChange={onLogoChange} />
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
        <Button type="submit" disabled={!isPictureAddressValid(draft.logoUrl)} loading={isPending}>
          Create organization
        </Button>
      </Group>
    </Stack>
  );
}
