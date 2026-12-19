import { Badge, Button, Group, Stack, Text } from '@mantine/core';
import { notifications } from '@mantine/notifications';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { listServices, listStaff, updateStaffMember } from '../../api/catalogApi';
import type { StaffMember } from '../../api/types';
import { Panel } from '../../components/layout/Panel';
import { AddStaffModal, AssignServicesModal } from './StaffModals';

function useToggleStaff(organizationId: number) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (member: StaffMember) =>
      updateStaffMember(member.staffId, { isActive: !member.isActive }),
    onSuccess: async (updated) => {
      notifications.show({
        title: updated.isActive ? 'Staff activated' : 'Staff deactivated',
        message: updated.fullName,
      });
      await queryClient.invalidateQueries({ queryKey: ['staff', organizationId] });
    },
    onError: (error) => {
      notifications.show({ color: 'red', title: 'Update failed', message: error.message });
    },
  });
}

function useStaffTabData(organizationId: number) {
  const staffQuery = useQuery({
    queryKey: ['staff', organizationId],
    queryFn: () => listStaff(organizationId),
  });
  const servicesQuery = useQuery({
    queryKey: ['services', organizationId],
    queryFn: () => listServices(organizationId),
  });
  return { staffList: staffQuery.data ?? [], services: servicesQuery.data ?? [] };
}

/** UC-11: owner staff directory, invitations and service assignments. */
export function StaffTab({
  organizationId,
}: Readonly<{ organizationId: number }>): React.JSX.Element {
  const [isAddOpen, setIsAddOpen] = useState(false);
  const [assignTarget, setAssignTarget] = useState<StaffMember | null>(null);
  const { staffList, services } = useStaffTabData(organizationId);
  const toggleMutation = useToggleStaff(organizationId);

  return (
    <Stack gap="md">
      <Group justify="flex-end">
        <Button
          size="sm"
          onClick={() => {
            setIsAddOpen(true);
          }}
        >
          Add staff member
        </Button>
      </Group>
      <StaffList
        staffList={staffList}
        isSaving={toggleMutation.isPending}
        onAssign={setAssignTarget}
        onToggle={(member) => {
          toggleMutation.mutate(member);
        }}
      />
      <AddStaffModal
        organizationId={organizationId}
        isOpen={isAddOpen}
        onClose={() => {
          setIsAddOpen(false);
        }}
      />
      <AssignServicesModal
        key={assignTarget?.staffId ?? 'closed'}
        organizationId={organizationId}
        member={assignTarget}
        services={services}
        onClose={() => {
          setAssignTarget(null);
        }}
      />
    </Stack>
  );
}

function StaffList({
  staffList,
  isSaving,
  onAssign,
  onToggle,
}: Readonly<{
  staffList: StaffMember[];
  isSaving: boolean;
  onAssign: (member: StaffMember) => void;
  onToggle: (member: StaffMember) => void;
}>): React.JSX.Element {
  if (staffList.length === 0) {
    return <Text c="dimmed">No staff members yet. Add a staff member to start scheduling.</Text>;
  }
  return (
    <Stack gap="sm">
      {staffList.map((member) => (
        <StaffRow
          key={member.staffId}
          member={member}
          isSaving={isSaving}
          onAssign={() => {
            onAssign(member);
          }}
          onToggle={() => {
            onToggle(member);
          }}
        />
      ))}
    </Stack>
  );
}

function StaffRow({
  member,
  isSaving,
  onAssign,
  onToggle,
}: Readonly<{
  member: StaffMember;
  isSaving: boolean;
  onAssign: () => void;
  onToggle: () => void;
}>): React.JSX.Element {
  return (
    <Panel>
      <Group justify="space-between" align="flex-start" wrap="wrap" gap="sm">
        <Stack gap={4}>
          <Group gap="xs">
            <Text fw={600}>{member.fullName}</Text>
            <Badge color={member.isActive ? 'accent' : 'gray'}>
              {member.isActive ? 'ACTIVE' : 'INACTIVE'}
            </Badge>
          </Group>
          <Text size="sm" c="dimmed">
            {member.title ?? 'Staff'} · capacity {member.capacity} · {member.serviceIds.length}{' '}
            services assigned
          </Text>
        </Stack>
        <Group gap="xs">
          <Button variant="default" size="xs" onClick={onAssign}>
            Assign services
          </Button>
          <Button
            variant="subtle"
            color={member.isActive ? 'red' : 'accent'}
            size="xs"
            loading={isSaving}
            onClick={onToggle}
          >
            {member.isActive ? 'Deactivate' : 'Activate'}
          </Button>
        </Group>
      </Group>
    </Panel>
  );
}
