import { Button, Group, Modal, MultiSelect, NumberInput, Stack, TextInput } from '@mantine/core';
import { notifications } from '@mantine/notifications';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useState, type ChangeEvent, type SyntheticEvent } from 'react';
import { createStaffMember, setStaffServices } from '../../api/catalogApi';
import type { CreateStaffRequest, Service, StaffMember } from '../../api/types';

export function AddStaffModal({
  organizationId,
  isOpen,
  onClose,
}: Readonly<{ organizationId: number; isOpen: boolean; onClose: () => void }>): React.JSX.Element {
  const queryClient = useQueryClient();
  const createMutation = useMutation({
    mutationFn: (request: CreateStaffRequest) => createStaffMember(organizationId, request),
    onSuccess: async (created) => {
      notifications.show({
        title: 'Staff member added',
        message: `An invitation e-mail with a temporary password was sent to ${created.fullName}.`,
      });
      await queryClient.invalidateQueries({ queryKey: ['staff', organizationId] });
      onClose();
    },
    onError: (error) => {
      notifications.show({ color: 'red', title: 'Could not add staff', message: error.message });
    },
  });

  return (
    <Modal opened={isOpen} onClose={onClose} title="Add staff member" centered>
      <AddStaffForm
        isPending={createMutation.isPending}
        onClose={onClose}
        onSubmit={(request) => {
          createMutation.mutate(request);
        }}
      />
    </Modal>
  );
}

function AddStaffForm({
  isPending,
  onClose,
  onSubmit,
}: Readonly<{
  isPending: boolean;
  onClose: () => void;
  onSubmit: (request: CreateStaffRequest) => void;
}>): React.JSX.Element {
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [title, setTitle] = useState('');
  const [capacity, setCapacity] = useState<number | string>(1);

  const onText = (setter: (value: string) => void) => (event: ChangeEvent<HTMLInputElement>) => {
    setter(event.currentTarget.value);
  };
  const handleSubmit = (event: SyntheticEvent<HTMLFormElement>): void => {
    event.preventDefault();
    onSubmit({
      fullName: fullName.trim(),
      email: email.trim(),
      title: title.trim() === '' ? undefined : title.trim(),
      capacity: Number(capacity),
    });
  };

  return (
    <form onSubmit={handleSubmit}>
      <Stack gap="sm">
        <TextInput label="Full name" required value={fullName} onChange={onText(setFullName)} />
        <TextInput label="E-mail" type="email" required value={email} onChange={onText(setEmail)} />
        <TextInput label="Title (optional)" value={title} onChange={onText(setTitle)} />
        <NumberInput label="Capacity" min={1} value={capacity} onChange={setCapacity} />
        <Group justify="flex-end" pt="xs">
          <Button variant="default" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" loading={isPending}>
            Add staff member
          </Button>
        </Group>
      </Stack>
    </form>
  );
}

function useSaveStaffServices(organizationId: number, staffId: number, onClose: () => void) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (serviceIds: number[]) => setStaffServices(staffId, serviceIds),
    onSuccess: async () => {
      notifications.show({ title: 'Services updated', message: 'Assignments saved.' });
      await queryClient.invalidateQueries({ queryKey: ['staff', organizationId] });
      onClose();
    },
    onError: (error) => {
      notifications.show({ color: 'red', title: 'Could not save', message: error.message });
    },
  });
}

export function AssignServicesModal({
  organizationId,
  member,
  services,
  onClose,
}: Readonly<{
  organizationId: number;
  member: StaffMember | null;
  services: Service[];
  onClose: () => void;
}>): React.JSX.Element {
  const [selectedIds, setSelectedIds] = useState<string[]>(() =>
    (member?.serviceIds ?? []).map(String),
  );
  const saveMutation = useSaveStaffServices(organizationId, member?.staffId ?? 0, onClose);
  const choices = services.map((service) => ({
    value: String(service.serviceId),
    label: service.name,
  }));

  return (
    <Modal
      opened={member !== null}
      onClose={onClose}
      title={member === null ? 'Assign services' : `Services of ${member.fullName}`}
      centered
    >
      <Stack gap="md">
        <MultiSelect
          label="Assigned services"
          data={choices}
          value={selectedIds}
          onChange={setSelectedIds}
        />
        <Group justify="flex-end">
          <Button variant="default" onClick={onClose}>
            Cancel
          </Button>
          <Button
            loading={saveMutation.isPending}
            onClick={() => {
              saveMutation.mutate(selectedIds.map(Number));
            }}
          >
            Save assignments
          </Button>
        </Group>
      </Stack>
    </Modal>
  );
}
