import {
  Badge,
  Button,
  ColorSwatch,
  Group,
  SegmentedControl,
  Stack,
  Text,
  TextInput,
} from '@mantine/core';
import { notifications } from '@mantine/notifications';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { listOrganizations, updateOrganization } from '../../api/organizationsApi';
import type { Organization } from '../../api/types';
import { Page } from '../../components/layout/Page';
import { Panel } from '../../components/layout/Panel';
import { CreateOrganizationModal } from './CreateOrganizationModal';

const DEFAULT_BRAND_COLOR = '#1f6b52';

const STATUS_FILTER = [
  { label: 'All', value: 'all' },
  { label: 'Active', value: 'active' },
  { label: 'Inactive', value: 'inactive' },
];

function useToggleOrganization() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (org: Organization) =>
      updateOrganization(org.organizationId, { isActive: !org.isActive }),
    onSuccess: async (updated) => {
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

/** UC-16: system admin organization search, creation and activation control. */
export function AdminOrganizationsPage(): React.JSX.Element {
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [isCreateOpen, setIsCreateOpen] = useState(false);

  const isActive = statusFilter === 'all' ? undefined : statusFilter === 'active';
  const orgsQuery = useQuery({
    queryKey: ['organizations', search, isActive],
    queryFn: () => listOrganizations({ query: search.trim() || undefined, isActive }),
  });
  const toggleMutation = useToggleOrganization();

  return (
    <Page
      title="Organizations"
      subtitle="Create organizations and manage their active status."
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
      <OrganizationList
        organizations={orgsQuery.data?.content ?? []}
        isUpdating={toggleMutation.isPending}
        onToggle={(org) => {
          toggleMutation.mutate(org);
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
  isUpdating,
  onToggle,
}: Readonly<{
  organizations: Organization[];
  isUpdating: boolean;
  onToggle: (org: Organization) => void;
}>): React.JSX.Element {
  if (organizations.length === 0) {
    return <Text c="dimmed">No organizations match the current filter.</Text>;
  }
  return (
    <Stack gap="sm">
      {organizations.map((org) => {
        const brandColor = org.terminology.brandColor ?? DEFAULT_BRAND_COLOR;
        return (
          <Panel key={org.organizationId}>
            <Group justify="space-between" align="flex-start" wrap="wrap" gap="sm">
              <Stack gap={4}>
                <Group gap="xs">
                  <ColorSwatch color={brandColor} size={14} withShadow={false} />
                  <Text fw={600}>{org.name}</Text>
                  <Badge color={org.isActive ? 'accent' : 'gray'}>
                    {org.isActive ? 'ACTIVE' : 'INACTIVE'}
                  </Badge>
                </Group>
                <Text size="sm" c="dimmed">
                  Owner: {org.ownerName ?? 'Unassigned'} · {org.timezone}
                  {org.address !== null && org.address !== '' ? ` · ${org.address}` : ''}
                </Text>
              </Stack>
              <Button
                variant="default"
                size="xs"
                loading={isUpdating}
                onClick={() => {
                  onToggle(org);
                }}
              >
                {org.isActive ? 'Deactivate' : 'Activate'}
              </Button>
            </Group>
          </Panel>
        );
      })}
    </Stack>
  );
}
