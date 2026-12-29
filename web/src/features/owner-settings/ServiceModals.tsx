import { Button, Group, Modal, NumberInput, Stack, TextInput } from '@mantine/core';
import { notifications } from '@mantine/notifications';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState, type ChangeEvent, type SyntheticEvent } from 'react';
import { createService, getAppointmentRule, setAppointmentRule } from '../../api/catalogApi';
import type { AppointmentRule, Service, ServiceRequest } from '../../api/types';

function toNullableNumber(value: number | string): number | null {
  return value === '' ? null : Number(value);
}

export function AddServiceModal({
  organizationId,
  isOpen,
  onClose,
}: Readonly<{ organizationId: number; isOpen: boolean; onClose: () => void }>): React.JSX.Element {
  const queryClient = useQueryClient();
  const createMutation = useMutation({
    mutationFn: (request: ServiceRequest) => createService(organizationId, request),
    onSuccess: async (created) => {
      notifications.show({ title: 'Service added', message: created.name });
      await queryClient.invalidateQueries({ queryKey: ['services', organizationId] });
      onClose();
    },
    onError: (error) => {
      notifications.show({ color: 'red', title: 'Could not add service', message: error.message });
    },
  });

  return (
    <Modal opened={isOpen} onClose={onClose} title="Add service" centered>
      <AddServiceForm
        isPending={createMutation.isPending}
        onClose={onClose}
        onSubmit={(request) => {
          createMutation.mutate(request);
        }}
      />
    </Modal>
  );
}

interface ServiceDraft {
  name: string;
  description: string;
  duration: number | string;
  buffer: number | string;
}

const EMPTY_SERVICE_DRAFT: ServiceDraft = { name: '', description: '', duration: 30, buffer: 0 };

function AddServiceForm({
  isPending,
  onClose,
  onSubmit,
}: Readonly<{
  isPending: boolean;
  onClose: () => void;
  onSubmit: (request: ServiceRequest) => void;
}>): React.JSX.Element {
  const [draft, setDraft] = useState<ServiceDraft>(EMPTY_SERVICE_DRAFT);
  const handleSubmit = (event: SyntheticEvent<HTMLFormElement>): void => {
    event.preventDefault();
    onSubmit({
      name: draft.name.trim(),
      description: draft.description.trim() === '' ? undefined : draft.description.trim(),
      expectedDurationMinutes: Number(draft.duration),
      bufferMinutes: Number(draft.buffer),
    });
  };

  return (
    <form onSubmit={handleSubmit}>
      <ServiceFormFields
        draft={draft}
        isPending={isPending}
        onChange={(patch) => {
          setDraft((current) => ({ ...current, ...patch }));
        }}
        onClose={onClose}
      />
    </form>
  );
}

function ModalActions({
  submitLabel,
  isSaving,
  onClose,
}: Readonly<{
  submitLabel: string;
  isSaving: boolean;
  onClose: () => void;
}>): React.JSX.Element {
  return (
    <Group justify="flex-end" pt="xs">
      <Button variant="default" onClick={onClose}>
        Cancel
      </Button>
      <Button type="submit" loading={isSaving}>
        {submitLabel}
      </Button>
    </Group>
  );
}

function ServiceFormFields({
  draft,
  isPending,
  onChange,
  onClose,
}: Readonly<{
  draft: ServiceDraft;
  isPending: boolean;
  onChange: (patch: Partial<ServiceDraft>) => void;
  onClose: () => void;
}>): React.JSX.Element {
  const onText = (field: 'name' | 'description') => (event: ChangeEvent<HTMLInputElement>) => {
    const value = event.currentTarget.value;
    onChange({ [field]: value });
  };
  const onNumber = (field: 'duration' | 'buffer') => (value: number | string) => {
    onChange({ [field]: value });
  };
  return (
    <Stack gap="sm">
      <TextInput label="Service name" required value={draft.name} onChange={onText('name')} />
      <TextInput
        label="Description (optional)"
        value={draft.description}
        onChange={onText('description')}
      />
      <NumberInput
        label="Expected duration (minutes)"
        min={1}
        max={480}
        required
        value={draft.duration}
        onChange={onNumber('duration')}
      />
      <NumberInput
        label="Buffer (minutes)"
        min={0}
        max={120}
        value={draft.buffer}
        onChange={onNumber('buffer')}
      />
      <ModalActions submitLabel="Add service" isSaving={isPending} onClose={onClose} />
    </Stack>
  );
}

export function ServiceRuleModal({
  service,
  onClose,
}: Readonly<{ service: Service | null; onClose: () => void }>): React.JSX.Element {
  const queryClient = useQueryClient();
  const ruleQuery = useQuery({
    queryKey: ['service-rule', service?.serviceId],
    queryFn: () => getAppointmentRule(service?.serviceId ?? 0),
    enabled: service !== null,
  });
  const saveMutation = useMutation({
    mutationFn: (rule: AppointmentRule) => setAppointmentRule(service?.serviceId ?? 0, rule),
    onSuccess: async () => {
      notifications.show({ title: 'Rules saved', message: 'Booking limits have been updated.' });
      await queryClient.invalidateQueries({ queryKey: ['service-rule', service?.serviceId] });
      onClose();
    },
    onError: (error) => {
      notifications.show({ color: 'red', title: 'Could not save rules', message: error.message });
    },
  });

  return (
    <Modal
      opened={service !== null}
      onClose={onClose}
      title={service === null ? 'Booking rules' : `Booking rules for ${service.name}`}
      centered
    >
      {service !== null && ruleQuery.isFetched && (
        <RuleForm
          key={JSON.stringify(ruleQuery.data)}
          initialRule={ruleQuery.data ?? null}
          isSaving={saveMutation.isPending}
          onClose={onClose}
          onSave={(rule) => {
            saveMutation.mutate(rule);
          }}
        />
      )}
    </Modal>
  );
}

interface RuleDraft {
  maxAdvanceDays: number | string;
  minLeadHours: number | string;
  cancelDeadlineHours: number | string;
  maxActivePerUser: number | string;
}

function toRuleDraft(rule: AppointmentRule | null): RuleDraft {
  return {
    maxAdvanceDays: rule?.maxAdvanceDays ?? '',
    minLeadHours: rule?.minLeadHours ?? '',
    cancelDeadlineHours: rule?.cancelDeadlineHours ?? '',
    maxActivePerUser: rule?.maxActivePerUser ?? '',
  };
}

function RuleForm({
  initialRule,
  isSaving,
  onClose,
  onSave,
}: Readonly<{
  initialRule: AppointmentRule | null;
  isSaving: boolean;
  onClose: () => void;
  onSave: (rule: AppointmentRule) => void;
}>): React.JSX.Element {
  const [draft, setDraft] = useState<RuleDraft>(() => toRuleDraft(initialRule));
  const submit = (): void => {
    onSave({
      maxAdvanceDays: toNullableNumber(draft.maxAdvanceDays),
      minLeadHours: toNullableNumber(draft.minLeadHours),
      cancelDeadlineHours: toNullableNumber(draft.cancelDeadlineHours),
      maxActivePerUser: toNullableNumber(draft.maxActivePerUser),
    });
  };
  return (
    <Stack gap="sm">
      <RuleFields
        draft={draft}
        onChange={(field, value) => {
          setDraft((current) => ({ ...current, [field]: value }));
        }}
      />
      <Group justify="flex-end" pt="xs">
        <Button variant="default" onClick={onClose}>
          Cancel
        </Button>
        <Button loading={isSaving} onClick={submit}>
          Save rules
        </Button>
      </Group>
    </Stack>
  );
}

function RuleFields({
  draft,
  onChange,
}: Readonly<{
  draft: RuleDraft;
  onChange: (field: keyof RuleDraft, value: number | string) => void;
}>): React.JSX.Element {
  return (
    <>
      <NumberInput
        label="Max advance days"
        min={0}
        value={draft.maxAdvanceDays}
        onChange={(value) => {
          onChange('maxAdvanceDays', value);
        }}
      />
      <NumberInput
        label="Minimum lead hours"
        min={0}
        value={draft.minLeadHours}
        onChange={(value) => {
          onChange('minLeadHours', value);
        }}
      />
      <NumberInput
        label="Cancel deadline hours"
        min={0}
        value={draft.cancelDeadlineHours}
        onChange={(value) => {
          onChange('cancelDeadlineHours', value);
        }}
      />
      <NumberInput
        label="Max active bookings per user"
        min={1}
        value={draft.maxActivePerUser}
        onChange={(value) => {
          onChange('maxActivePerUser', value);
        }}
      />
    </>
  );
}
