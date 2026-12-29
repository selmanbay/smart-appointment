import { Badge, Button, Group, SegmentedControl, Stack, Text } from '@mantine/core';
import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { listScheduleChangeRequests } from '../../api/scheduleApi';
import type { ScheduleChangeRequest, ScheduleChangeStatus } from '../../api/types';
import { formatCount } from '../../components/format';
import { Rows } from '../../components/layout/Rows';
import { DecisionDialog, type PendingDecision } from './DecisionDialog';
import { formatRequestedShift, REQUEST_STATUS_STYLE } from './scheduleRequestLabels';

const STATUS_FILTER = [
  { label: 'Pending', value: 'PENDING' },
  { label: 'Approved', value: 'APPROVED' },
  { label: 'Rejected', value: 'REJECTED' },
];

/** UC-10: owner approval queue for staff working-hours change requests. */
export function ScheduleRequestsTab({
  organizationId,
}: Readonly<{ organizationId: number }>): React.JSX.Element {
  const [status, setStatus] = useState<ScheduleChangeStatus>('PENDING');
  const requestsQuery = useQuery({
    queryKey: ['schedule-change-requests', organizationId, status],
    queryFn: () => listScheduleChangeRequests(organizationId, status),
  });
  const [pending, setPending] = useState<PendingDecision | null>(null);
  const requests = requestsQuery.data ?? [];

  return (
    <Stack gap="xl">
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
        <Rows>
          {requests.map((request) => (
            <RequestRow
              key={request.requestId}
              request={request}
              onDecide={(decision) => {
                setPending({ request, decision });
              }}
            />
          ))}
        </Rows>
      )}
      <DecisionDialog
        pending={pending}
        onClose={() => {
          setPending(null);
        }}
      />
    </Stack>
  );
}

function RequestRow({
  request,
  onDecide,
}: Readonly<{
  request: ScheduleChangeRequest;
  onDecide: (decision: PendingDecision['decision']) => void;
}>): React.JSX.Element {
  return (
    <Group justify="space-between" gap="md">
      <Stack gap={4}>
        <Group gap="xs">
          <Text fw={600}>{request.staffName}</Text>
          <Badge color={REQUEST_STATUS_STYLE[request.status].color}>
            {REQUEST_STATUS_STYLE[request.status].label}
          </Badge>
        </Group>
        <Text size="sm" c="dimmed">
          {formatRequestedShift(request)},{' '}
          {formatCount(request.conflictingAppointmentCount, 'conflicting booking')}
        </Text>
      </Stack>
      {request.status === 'PENDING' && <DecisionButtons onDecide={onDecide} />}
    </Group>
  );
}

function DecisionButtons({
  onDecide,
}: Readonly<{ onDecide: (decision: PendingDecision['decision']) => void }>): React.JSX.Element {
  return (
    <Group gap="xs">
      <Button
        variant="subtle"
        color="red"
        onClick={() => {
          onDecide('REJECTED');
        }}
      >
        Reject
      </Button>
      <Button
        onClick={() => {
          onDecide('APPROVED');
        }}
      >
        Approve
      </Button>
    </Group>
  );
}
