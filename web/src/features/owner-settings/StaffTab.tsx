import { Badge, Button, Group, Stack, Text } from '@mantine/core';
import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { listServices, listStaff } from '../../api/catalogApi';
import type { Service, StaffMember } from '../../api/types';
import { formatCount } from '../../components/format';
import { Rows } from '../../components/layout/Rows';
import { ProfilePhoto } from '../../components/profile-photo/ProfilePhoto';
import { EditStaffModal } from './EditStaffModal';
import { AddStaffModal, AssignServicesModal } from './StaffModals';
import { ToggleStaffDialog } from './ToggleStaffDialog';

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

type StaffDialog = 'edit' | 'services' | 'toggle';

interface OpenDialog {
  name: StaffDialog;
  member: StaffMember;
}

/** UC-11: owner staff directory, invitations and service assignments. */
export function StaffTab({
  organizationId,
}: Readonly<{ organizationId: number }>): React.JSX.Element {
  const [isAddOpen, setIsAddOpen] = useState(false);
  const [openDialog, setOpenDialog] = useState<OpenDialog | null>(null);
  const { staffList, services } = useStaffTabData(organizationId);

  return (
    <Stack gap="xl">
      <Group justify="space-between">
        <Text c="dimmed">{formatCount(staffList.length, 'staff member')}</Text>
        <Button
          onClick={() => {
            setIsAddOpen(true);
          }}
        >
          Add staff member
        </Button>
      </Group>
      <StaffList
        staffList={staffList}
        onOpen={(name, member) => {
          setOpenDialog({ name, member });
        }}
      />
      <StaffDialogs
        organizationId={organizationId}
        services={services}
        openDialog={openDialog}
        onClose={() => {
          setOpenDialog(null);
        }}
      />
      <AddStaffModal
        organizationId={organizationId}
        isOpen={isAddOpen}
        onClose={() => {
          setIsAddOpen(false);
        }}
      />
    </Stack>
  );
}

function StaffDialogs({
  organizationId,
  services,
  openDialog,
  onClose,
}: Readonly<{
  organizationId: number;
  services: Service[];
  openDialog: OpenDialog | null;
  onClose: () => void;
}>): React.JSX.Element {
  const findMember = (name: StaffDialog): StaffMember | null =>
    openDialog?.name === name ? openDialog.member : null;
  const assignTarget = findMember('services');
  return (
    <>
      <EditStaffModal
        organizationId={organizationId}
        member={findMember('edit')}
        onClose={onClose}
      />
      <ToggleStaffDialog
        organizationId={organizationId}
        member={findMember('toggle')}
        onClose={onClose}
      />
      <AssignServicesModal
        key={assignTarget?.staffId ?? 'closed'}
        organizationId={organizationId}
        member={assignTarget}
        services={services}
        onClose={onClose}
      />
    </>
  );
}

function StaffList({
  staffList,
  onOpen,
}: Readonly<{
  staffList: StaffMember[];
  onOpen: (name: StaffDialog, member: StaffMember) => void;
}>): React.JSX.Element {
  if (staffList.length === 0) {
    return <Text c="dimmed">No staff members yet. Add a staff member to start scheduling.</Text>;
  }
  return (
    <Rows>
      {staffList.map((member) => (
        <StaffRow
          key={member.staffId}
          member={member}
          onOpen={(name) => {
            onOpen(name, member);
          }}
        />
      ))}
    </Rows>
  );
}

function StaffRow({
  member,
  onOpen,
}: Readonly<{
  member: StaffMember;
  onOpen: (name: StaffDialog) => void;
}>): React.JSX.Element {
  return (
    <Group justify="space-between" gap="md">
      <Group wrap="nowrap" gap="lg">
        <ProfilePhoto photoUrl={member.photoUrl} size={64} />
        <Stack gap={2}>
          <Group gap="xs">
            <Text fw={600}>{member.fullName}</Text>
            {!member.isActive && <Badge color="gray">Inactive</Badge>}
          </Group>
          <Text size="sm">{member.title ?? 'Staff'}</Text>
          <Text size="sm" c="dimmed">
            {formatCount(member.serviceIds.length, 'service')}, capacity {member.capacity}
          </Text>
        </Stack>
      </Group>
      <StaffActions member={member} onOpen={onOpen} />
    </Group>
  );
}

function StaffActions({
  member,
  onOpen,
}: Readonly<{
  member: StaffMember;
  onOpen: (name: StaffDialog) => void;
}>): React.JSX.Element {
  return (
    <Group gap="xs">
      <Button
        variant="default"
        aria-label={`Edit ${member.fullName}`}
        onClick={() => {
          onOpen('edit');
        }}
      >
        Edit
      </Button>
      <Button
        variant="default"
        onClick={() => {
          onOpen('services');
        }}
      >
        Assign services
      </Button>
      <Button
        variant="subtle"
        color={member.isActive ? 'red' : 'accent'}
        onClick={() => {
          onOpen('toggle');
        }}
      >
        {member.isActive ? 'Deactivate' : 'Activate'}
      </Button>
    </Group>
  );
}
