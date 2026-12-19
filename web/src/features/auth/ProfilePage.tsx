import { Avatar, Badge, Button, Divider, Group, Stack, Text } from '@mantine/core';
import { useNavigate } from 'react-router';
import { Page } from '../../components/layout/Page';
import { Panel } from '../../components/layout/Panel';
import { ROLE_LABEL } from '../../components/session/roleLabels';
import { useSession } from '../../components/session/SessionContext';

function initialsOf(fullName: string): string {
  return fullName
    .split(' ')
    .filter((part) => part.length > 0)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? '')
    .join('');
}

/** Signed-in account overview and sign-out action (used by mobile bottom nav and desktop). */
export function ProfilePage(): React.JSX.Element {
  const { account, signOut } = useSession();
  const navigate = useNavigate();

  if (account === null) {
    return <Page title="Profile">Not signed in.</Page>;
  }

  const handleSignOut = (): void => {
    void signOut().then(() => {
      void navigate('/sign-in');
    });
  };

  return (
    <Page title="Profile" subtitle="Your account and active role.">
      <Panel>
        <Stack gap="md">
          <Group gap="md" wrap="nowrap">
            <Avatar color="accent" radius="xl" size="lg">
              {initialsOf(account.fullName)}
            </Avatar>
            <Stack gap={4}>
              <Text fw={600} size="lg">
                {account.fullName}
              </Text>
              <Badge w="fit-content">{ROLE_LABEL[account.role]}</Badge>
            </Stack>
          </Group>
          <Divider />
          <Stack gap="xs">
            <DetailRow label="Organization" value={account.organizationName} />
            {account.email !== undefined && <DetailRow label="E-mail" value={account.email} />}
            {account.phone !== undefined && account.phone !== null && account.phone !== '' && (
              <DetailRow label="Phone" value={account.phone} />
            )}
          </Stack>
          <Divider />
          <Group justify="flex-end">
            <Button variant="subtle" color="red" onClick={handleSignOut}>
              Sign out
            </Button>
          </Group>
        </Stack>
      </Panel>
    </Page>
  );
}

function DetailRow({
  label,
  value,
}: Readonly<{ label: string; value: string }>): React.JSX.Element {
  return (
    <Group justify="space-between" gap="sm">
      <Text size="sm" c="dimmed">
        {label}
      </Text>
      <Text size="sm" fw={500}>
        {value}
      </Text>
    </Group>
  );
}
