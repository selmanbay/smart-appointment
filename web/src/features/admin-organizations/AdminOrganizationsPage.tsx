import { Badge, Button, Group, SegmentedControl, Stack, Text, TextInput } from '@mantine/core';
import { notifications } from '@mantine/notifications';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { listOrganizations, updateOrganization } from '../../api/organizationsApi';
import type { Organization } from '../../api/types';
import { ConfirmDialog, type Confirmation } from '../../components/confirm/ConfirmDialog';
import { Page } from '../../components/layout/Page';
import { Rows } from '../../components/layout/Rows';
import { OrganizationLogo } from '../../components/organization-logo/OrganizationLogo';
import { ACTIVITY_STYLE } from '../../components/statusStyle';
import { CreateOrganizationModal } from './CreateOrganizationModal';

const STATUS_FILTER = [
  { label: 'All', value: 'all' },
  { label: 'Active', value: 'active' },
  { label: 'Inactive', value: 'inactive' },
];

function useToggleOrganization(onDone: () => void) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (org: Organization) =>
      updateOrganization(org.organizationId, { isActive: !org.isActive }),
    onSuccess: async (updated) => {
      onDone();
      notifications.show({
        title: updated.isActive ? 'Organization activated' : 'Organization deactivated',
        message: updated.name,
      });
      await queryClient.invalidateQueries({ queryKey: ['organizations'] });
    },
    onError: (error) => {
      notifications.show({ color: 'red', title: 'Update failed', message: error.message });
    },
  });
}

function describeToggle(org: Organization): Confirmation {
  const owner = org.ownerName ?? 'No owner yet';
  if (org.isActive) {
    return {
      title: `Deactivate ${org.name}?`,
      subject: owner,
      before: ACTIVITY_STYLE.active,
      after: ACTIVITY_STYLE.inactive,
      keepLabel: 'Keep active',
      confirmLabel: 'Deactivate',
      isDestructive: true,
    };
  }
  return {
    title: `Activate ${org.name}?`,
    subject: owner,
    before: ACTIVITY_STYLE.inactive,
    after: ACTIVITY_STYLE.active,
    keepLabel: 'Keep inactive',
    confirmLabel: 'Activate',
    isDestructive: false,
  };
}

/** Activating and deactivating share one question about the chosen organization. */
function ToggleDialog({
  org,
  onClose,
}: Readonly<{ org: Organization | null; onClose: () => void }>): React.JSX.Element {
  const toggleMutation = useToggleOrganization(onClose);
  return (
    <ConfirmDialog
      confirmation={org === null ? null : describeToggle(org)}
      isSaving={toggleMutation.isPending}
      onConfirm={() => {
        if (org !== null) {
          toggleMutation.mutate(org);
        }
      }}
      onClose={onClose}
    />
  );
}

/** UC-16: system admin organization search, creation and activation control. */
export function AdminOrganizationsPage(): React.JSX.Element {
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [toggleTarget, setToggleTarget] = useState<Organization | null>(null);

  const isActive = statusFilter === 'all' ? undefined : statusFilter === 'active';
  const orgsQuery = useQuery({
    queryKey: ['organizations', search, isActive],
    queryFn: () => listOrganizations({ query: search.trim() || undefined, isActive }),
  });

  return (
    <Page
      title="Organizations"
      actions={
        <Button
          onClick={() => {
            setIsCreateOpen(true);
          }}
        >
          Add organization
        </Button>
      }
    >
      <OrganizationFilterBar
        search={search}
        statusFilter={statusFilter}
        onSearchChange={setSearch}
        onStatusChange={setStatusFilter}
      />
      <OrganizationList organizations={orgsQuery.data?.content ?? []} onToggle={setToggleTarget} />
      <ToggleDialog
        org={toggleTarget}
        onClose={() => {
          setToggleTarget(null);
        }}
      />
      <CreateOrganizationModal
        isOpen={isCreateOpen}
        onClose={() => {
          setIsCreateOpen(false);
        }}
      />
    </Page>
  );
}

function OrganizationFilterBar({
  search,
  statusFilter,
  onSearchChange,
  onStatusChange,
}: Readonly<{
  search: string;
  statusFilter: string;
  onSearchChange: (value: string) => void;
  onStatusChange: (value: string) => void;
}>): React.JSX.Element {
  return (
    <Group gap="sm" wrap="wrap">
      <TextInput
        placeholder="Search by organization or owner name"
        aria-label="Search organizations"
        w={300}
        maw="100%"
        value={search}
        onChange={(event) => {
          onSearchChange(event.currentTarget.value);
        }}
      />
      <SegmentedControl
        data={STATUS_FILTER}
        value={statusFilter}
        onChange={onStatusChange}
        aria-label="Filter by status"
      />
    </Group>
  );
}

function OrganizationList({
  organizations,
  onToggle,
}: Readonly<{
  organizations: Organization[];
  onToggle: (org: Organization) => void;
}>): React.JSX.Element {
  if (organizations.length === 0) {
    return <Text c="dimmed">No organizations match the current filter.</Text>;
  }
  return (
    <Rows>
      {organizations.map((org) => (
        <OrganizationRow
          key={org.organizationId}
          org={org}
          onToggle={() => {
            onToggle(org);
          }}
        />
      ))}
    </Rows>
  );
}

function OrganizationRow({
  org,
  onToggle,
}: Readonly<{ org: Organization; onToggle: () => void }>): React.JSX.Element {
  return (
    <Group justify="space-between" gap="md">
      <Group wrap="nowrap" gap="md">
        <OrganizationLogo logoUrl={org.logoUrl} size={44} />
        <Stack gap={2}>
          <Group gap="xs">
            <Text fw={600}>{org.name}</Text>
            {!org.isActive && <Badge color="gray">Inactive</Badge>}
          </Group>
          {org.address !== null && org.address !== '' && <Text size="sm">{org.address}</Text>}
          <Text size="sm" c="dimmed">
            {org.ownerName ?? 'No owner yet'}, {org.timezone}
          </Text>
        </Stack>
      </Group>
      <Button
        variant={org.isActive ? 'subtle' : 'default'}
        color={org.isActive ? 'red' : 'accent'}
        onClick={onToggle}
      >
        {org.isActive ? 'Deactivate' : 'Activate'}
      </Button>
    </Group>
  );
}
