import { Chip, Group } from '@mantine/core';
import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { listDurationSuggestions } from '../../api/analyticsApi';
import type { DurationSuggestion } from '../../api/types';
import { Panel } from '../../components/layout/Panel';
import { ChangeDurationDialog } from './ChangeDurationDialog';
import { DurationComparison } from './DurationComparison';

/** UC-12: services that need another duration, first on the page because they ask for a decision. */
export function DurationSuggestions({
  organizationId,
}: Readonly<{ organizationId: number }>): React.JSX.Element | null {
  const [selectedServiceId, setSelectedServiceId] = useState<number | null>(null);
  const [accepted, setAccepted] = useState<DurationSuggestion | null>(null);
  const suggestions =
    useQuery({
      queryKey: ['duration-suggestions', organizationId],
      queryFn: () => listDurationSuggestions(organizationId),
    }).data ?? [];
  const shown =
    suggestions.find(({ serviceId }) => serviceId === selectedServiceId) ?? suggestions.at(0);

  return (
    <>
      {shown !== undefined && (
        <Panel>
          {suggestions.length > 1 && (
            <ServiceChoice
              suggestions={suggestions}
              selectedServiceId={shown.serviceId}
              onSelect={setSelectedServiceId}
            />
          )}
          <DurationComparison
            key={shown.serviceId}
            suggestion={shown}
            onAccept={() => {
              setAccepted(shown);
            }}
          />
        </Panel>
      )}
      <ChangeDurationDialog
        organizationId={organizationId}
        suggestion={accepted}
        onClose={() => {
          setAccepted(null);
        }}
      />
    </>
  );
}

function ServiceChoice({
  suggestions,
  selectedServiceId,
  onSelect,
}: Readonly<{
  suggestions: DurationSuggestion[];
  selectedServiceId: number;
  onSelect: (serviceId: number) => void;
}>): React.JSX.Element {
  return (
    <Chip.Group
      value={String(selectedServiceId)}
      onChange={(serviceId) => {
        onSelect(Number(serviceId));
      }}
    >
      <Group gap="sm" mb={28} role="radiogroup" aria-label="Service">
        {suggestions.map(({ serviceId, serviceName }) => (
          <Chip key={serviceId} value={String(serviceId)} w="auto" size="md">
            {serviceName}
          </Chip>
        ))}
      </Group>
    </Chip.Group>
  );
}
