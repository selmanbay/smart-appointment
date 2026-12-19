import { Badge, Button, Group, SegmentedControl, Stack, Text } from '@mantine/core';
import { notifications } from '@mantine/notifications';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { decideScheduleChangeRequest, listScheduleChangeRequests } from '../../api/scheduleApi';
import type { ScheduleChangeRequest, ScheduleChangeStatus } from '../../api/types';
import { Panel } from '../../components/layout/Panel';

const DAY_NAMES: Record<number, string> = {
  1: 'Monday',
  2: 'Tuesday',
  3: 'Wednesday',
  4: 'Thursday',
  5: 'Friday',
  6: 'Saturday',
  7: 'Sunday',
};

const STATUS_FILTER = [
  { label: 'Pending', value: 'PENDING' },
  { label: 'Approved', value: 'APPROVED' },
  { label: 'Rejected', value: 'REJECTED' },
];

const STATUS_COLOR: Record<ScheduleChangeStatus, string> = {
  PENDING: 'yellow',
  APPROVED: 'accent',
  REJECTED: 'red',
};

function useDecisionMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      requestId,
      decision,
    }: {
      requestId: number;
      decision: 'APPROVED' | 'REJECTED';
    }) => decideScheduleChangeRequest(requestId, decision),
    onSuccess: async (updated) => {
      notifications.show({
        title: updated.status === 'APPROVED' ? 'Request approved' : 'Request rejected',
        message:
          updated.status === 'APPROVED'
            ? 'Working hours updated and affected customers were notified.'
            : 'The current schedule remains unchanged.',
      });
      await queryClient.invalidateQueries({ queryKey: ['schedule-change-requests'] });
    },
    onError: (error) => {
      notifications.show({ color: 'red', title: 'Decision failed', message: error.message });
    },
  });
}

/** UC-10: owner approval queue for staff working-hours change requests. */
export function ScheduleRequestsTab({
  organizationId,
}: Readonly<{ organizationId: number }>): React.JSX.Element {
  const [status, setStatus] = useState<ScheduleChangeStatus>('PENDING');
  const requestsQuery = useQuery({
    queryKey: ['schedule-change-requests', organizationId, status],
    queryFn: () => listScheduleChangeRequests(organizationId, status),
  });
  const decideMutation = useDecisionMutation();
  const requests = requestsQuery.data ?? [];

  return (
    <Stack gap="md">
      <SegmentedControl
        w="fit-content"
        data={STATUS_FILTER}
        value={status}
        onChange={(value) => {
          setStatus(value as ScheduleChangeStatus);
        }}
        aria-label="Filter requests by status"
      />
      {requests.length === 0 ? (
        <Text c="dimmed">No schedule change requests in this status.</Text>
      ) : (
        <Stack gap="sm">
          {requests.map((request) => (
            <RequestRow
              key={request.requestId}
              request={request}
              isSaving={decideMutation.isPending}
              onDecide={(decision) => {
                decideMutation.mutate({ requestId: request.requestId, decision });
              }}
            />
          ))}
        </Stack>
      )}
    </Stack>
  );
}

function RequestRow({
  request,
  isSaving,
  onDecide,
}: Readonly<{
  request: ScheduleChangeRequest;
  isSaving: boolean;
  onDecide: (decision: 'APPROVED' | 'REJECTED') => void;
}>): React.JSX.Element {
  const dayLabel = DAY_NAMES[request.dayOfWeek] ?? `Day ${String(request.dayOfWeek)}`;
  return (
    <Panel>
      <Group justify="space-between" align="flex-start" wrap="wrap" gap="sm">
        <Stack gap={4}>
          <Group gap="xs">
            <Text fw={600}>{request.staffName}</Text>
            <Badge color={STATUS_COLOR[request.status]}>{request.status}</Badge>
          </Group>
          <Text size="sm" c="dimmed">
            {dayLabel} · {request.newStartTime}–{request.newEndTime} ·{' '}
            {request.conflictingAppointmentCount} conflicting bookings
          </Text>
        </Stack>
        {request.status === 'PENDING' && (
          <DecisionButtons isSaving={isSaving} onDecide={onDecide} />
        )}
      </Group>
    </Panel>
  );
}

function DecisionButtons({
  isSaving,
  onDecide,
}: Readonly<{
  isSaving: boolean;
  onDecide: (decision: 'APPROVED' | 'REJECTED') => void;
}>): React.JSX.Element {
  return (
    <Group gap="xs">
      <Button
        variant="subtle"
        color="red"
        size="xs"
        loading={isSaving}
        onClick={() => {
          onDecide('REJECTED');
        }}
      >
        Reject
      </Button>
      <Button
        size="xs"
        loading={isSaving}
        onClick={() => {
          onDecide('APPROVED');
        }}
      >
        Approve
      </Button>
    </Group>
  );
}
