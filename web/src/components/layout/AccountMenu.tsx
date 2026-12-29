import { Group, Menu, Text, UnstyledButton } from '@mantine/core';
import { IconChevronDown, IconLogout, IconUser } from '@tabler/icons-react';
import { Link, useNavigate } from 'react-router';
import type { Account } from '../../api/types';
import { ProfilePhoto } from '../profile-photo/ProfilePhoto';
import { ROLE_LABEL } from '../session/roleLabels';
import { useSession } from '../session/SessionContext';

/** Who is signed in; opens profile and sign-out. */
export function AccountMenu({ account }: Readonly<{ account: Account }>): React.JSX.Element {
  const { signOut } = useSession();
  const navigate = useNavigate();
  const handleSignOut = (): void => {
    void signOut().then(() => {
      void navigate('/sign-in');
    });
  };
  return (
    <Menu position="bottom-end" width={220}>
      <Menu.Target>
        <UnstyledButton variant="tab" px={6} py={4} aria-label={`Account of ${account.fullName}`}>
          <Group gap={8} wrap="nowrap">
            <ProfilePhoto photoUrl={null} size={34} />
            <IconChevronDown size={16} />
          </Group>
        </UnstyledButton>
      </Menu.Target>
      <Menu.Dropdown>
        <Text px="sm" pt="xs" fw={600} truncate>
          {account.fullName}
        </Text>
        <Text px="sm" pb="xs" size="sm" c="dimmed">
          {ROLE_LABEL[account.role]}
        </Text>
        <Menu.Divider />
        <Menu.Item component={Link} to="/profile" leftSection={<IconUser size={16} />}>
          Profile
        </Menu.Item>
        <Menu.Item leftSection={<IconLogout size={16} />} onClick={handleSignOut}>
          Sign out
        </Menu.Item>
      </Menu.Dropdown>
    </Menu>
  );
}
