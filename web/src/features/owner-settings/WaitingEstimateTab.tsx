import {
  Button,
  Group,
  Input,
  NumberInput,
  SegmentedControl,
  Skeleton,
  Stack,
  Text,
} from '@mantine/core';
import { notifications } from '@mantine/notifications';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState, type SyntheticEvent } from 'react';
import type { WaitingEstimate, WaitingEstimateSettings } from '../../api/types';
import { getWaitingEstimate, setWaitingEstimate } from '../../api/waitingEstimateApi';
import { formatPercent } from '../../components/format';
import { Panel } from '../../components/layout/Panel';
import { Section } from '../../components/layout/Section';
import { ServiceLearningList } from './ServiceLearningList';

const SUGGESTED_WEIGHTS = [0.02, 0.05, 0.1, 0.2];
const MIN_TRAINING_SERVICES = 5;
const MAX_TRAINING_SERVICES = 500;

/** F9: how waits are estimated, and what each service has learned so far. */
export function WaitingEstimateTab({
  organizationId,
}: Readonly<{ organizationId: number }>): React.JSX.Element {
  const queryClient = useQueryClient();
  const queryKey = ['waiting-estimate', organizationId];
  const estimate = useQuery({ queryKey, queryFn: () => getWaitingEstimate(organizationId) });
  const saveMutation = useMutation({
    mutationFn: (settings: WaitingEstimateSettings) => setWaitingEstimate(organizationId, settings),
    onSuccess: (saved) => {
      queryClient.setQueryData<WaitingEstimate>(queryKey, saved);
      notifications.show({ title: 'Settings saved', message: 'Waiting estimates updated.' });
    },
    onError: (error) => {
      notifications.show({ color: 'red', title: 'Could not save', message: error.message });
    },
  });
  if (estimate.isError) {
    return <Text c="red">The settings could not be loaded. Try again in a moment.</Text>;
  }
  if (estimate.data === undefined) {
    return <Skeleton h={240} radius="lg" aria-label="Loading settings" />;
  }
  const { lastServiceWeight, trainingServices, services } = estimate.data;
  return (
    <Stack gap="xl">
      <SettingsForm
        key={`${String(lastServiceWeight)}-${String(trainingServices)}`}
        saved={{ lastServiceWeight, trainingServices }}
        isSaving={saveMutation.isPending}
        onSubmit={saveMutation.mutate}
      />
      <Section title="Learned per service">
        <ServiceLearningList services={services} trainingServices={trainingServices} />
      </Section>
    </Stack>
  );
}

/** The suggested weights, and the saved one when it is none of them. */
function listWeights(savedWeight: number): number[] {
  return [...new Set([...SUGGESTED_WEIGHTS, savedWeight])].sort((first, second) => first - second);
}

function isTrainingCountValid(count: number): boolean {
  return (
    Number.isInteger(count) && count >= MIN_TRAINING_SERVICES && count <= MAX_TRAINING_SERVICES
  );
}

function SettingsForm({
  saved,
  isSaving,
  onSubmit,
}: Readonly<{
  saved: WaitingEstimateSettings;
  isSaving: boolean;
  onSubmit: (settings: WaitingEstimateSettings) => void;
}>): React.JSX.Element {
  const [lastServiceWeight, setLastServiceWeight] = useState(saved.lastServiceWeight);
  const [trainingCount, setTrainingCount] = useState<number | string>(saved.trainingServices);
  const trainingServices = Number(trainingCount);
  const isValid = isTrainingCountValid(trainingServices);
  const isChanged =
    lastServiceWeight !== saved.lastServiceWeight || trainingServices !== saved.trainingServices;
  const handleSubmit = (event: SyntheticEvent<HTMLFormElement>): void => {
    event.preventDefault();
    onSubmit({ lastServiceWeight, trainingServices });
  };
  return (
    <Panel>
      <form onSubmit={handleSubmit}>
        <Group align="flex-end" gap="xl">
          <WeightChoice
            savedWeight={saved.lastServiceWeight}
            weight={lastServiceWeight}
            onChange={setLastServiceWeight}
          />
          <NumberInput
            label="Completed services before estimates show"
            min={MIN_TRAINING_SERVICES}
            max={MAX_TRAINING_SERVICES}
            allowDecimal={false}
            value={trainingCount}
            error={isValid ? undefined : 'Enter a number from 5 to 500'}
            onChange={setTrainingCount}
          />
          <Button type="submit" disabled={!isChanged || !isValid} loading={isSaving}>
            Save
          </Button>
        </Group>
      </form>
    </Panel>
  );
}

function WeightChoice({
  savedWeight,
  weight,
  onChange,
}: Readonly<{
  savedWeight: number;
  weight: number;
  onChange: (weight: number) => void;
}>): React.JSX.Element {
  return (
    <Stack gap={4}>
      <Input.Label component="div">Weight of the last service</Input.Label>
      <SegmentedControl
        aria-label="Weight of the last service"
        value={String(weight)}
        data={listWeights(savedWeight).map((option) => ({
          value: String(option),
          label: formatPercent(option),
        }))}
        onChange={(value) => {
          onChange(Number(value));
        }}
      />
    </Stack>
  );
}
