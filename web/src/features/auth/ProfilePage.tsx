import { Button, Group, Stack, Text, Title } from '@mantine/core';
import { useNavigate } from 'react-router';
import { Page } from '../../components/layout/Page';
import { Rows } from '../../components/layout/Rows';
import { ProfilePhoto } from '../../components/profile-photo/ProfilePhoto';
import { ROLE_LABEL } from '../../components/session/roleLabels';
import { useSession } from '../../components/session/SessionContext';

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
    <Page title="Profile">
      <Stack gap={32} maw={560}>
        <Group gap="lg" wrap="nowrap">
          <ProfilePhoto photoUrl={null} size={84} />
          <Stack gap={2}>
            <Title order={2} fz={28}>
              {account.fullName}
            </Title>
            <Text c="dimmed">{ROLE_LABEL[account.role]}</Text>
          </Stack>
        </Group>
        <Rows isCompact>
          <DetailRow label="Organization" value={account.organizationName} />
          {account.email !== undefined && <DetailRow label="E-mail" value={account.email} />}
          {account.phone !== undefined && account.phone !== null && account.phone !== '' && (
            <DetailRow label="Phone" value={account.phone} />
          )}
        </Rows>
        <Button variant="default" w="fit-content" onClick={handleSignOut}>
          Sign out
        </Button>
      </Stack>
    </Page>
  );
}

function DetailRow({
  label,
  value,
}: Readonly<{ label: string; value: string }>): React.JSX.Element {
  return (
    <Group justify="space-between" gap="sm">
      <Text c="dimmed">{label}</Text>
      <Text fw={500}>{value}</Text>
    </Group>
  );
}
