import {
  AppShell,
  Badge,
  Button,
  Group,
  NavLink,
  Stack,
  Text,
  useMantineTheme,
} from '@mantine/core';
import { useMediaQuery } from '@mantine/hooks';
import { Link, Outlet, useLocation, useNavigate } from 'react-router';
import { ROLE_LABEL } from '../session/roleLabels';
import { useSession } from '../session/SessionContext';
import { MobileBottomBar } from './MobileBottomBar';
import { NAVIGATION } from './navigation';

export function AppFrame(): React.JSX.Element {
  const theme = useMantineTheme();
  const isMobile = useMediaQuery('(max-width: 48em)');
  const { account } = useSession();
  const { pathname } = useLocation();
  const links = account === null ? [] : NAVIGATION[account.role];

  return (
    <AppShell
      header={{ height: 56 }}
      navbar={{ width: 240, breakpoint: 'sm', collapsed: { mobile: true } }}
      footer={{ height: 64, collapsed: !isMobile || links.length === 0 }}
      padding={{ base: 'md', sm: 'lg' }}
    >
      <AppShell.Header px={{ base: 'md', sm: 'lg' }}>
        <FrameHeader />
      </AppShell.Header>
      <AppShell.Navbar p="sm">
        <Stack gap="xs">
          {account !== null && (
            <Text size="xs" c="dimmed" px="sm" pb="xs">
              {account.organizationName}
            </Text>
          )}
          {links.map((link) => (
            <NavLink
              key={link.path}
              component={Link}
              to={link.path}
              label={link.label}
              leftSection={link.icon}
              active={pathname === link.path}
            />
          ))}
        </Stack>
      </AppShell.Navbar>
      <AppShell.Main bg={theme.other.canvas as string}>
        <Outlet />
      </AppShell.Main>
      <AppShell.Footer hiddenFrom="sm">
        <MobileBottomBar links={links} pathname={pathname} />
      </AppShell.Footer>
    </AppShell>
  );
}

function FrameHeader(): React.JSX.Element {
  const { account, signOut } = useSession();
  const navigate = useNavigate();
  const handleSignOut = (): void => {
    void signOut().then(() => {
      void navigate('/sign-in');
    });
  };
  return (
    <Group h="100%" justify="space-between" wrap="nowrap">
      <Text fw={600} truncate>
        Smart Appointment
      </Text>
      {account !== null && (
        <Group gap="sm" wrap="nowrap">
          <Badge hiddenFrom="sm" variant="light" color="gray">
            {ROLE_LABEL[account.role]}
          </Badge>
          <Text size="sm" visibleFrom="sm">
            {account.fullName}
          </Text>
          <Text size="sm" c="dimmed" visibleFrom="sm">
            {ROLE_LABEL[account.role]}
          </Text>
          <Button variant="subtle" size="xs" visibleFrom="sm" onClick={handleSignOut}>
            Sign out
          </Button>
        </Group>
      )}
    </Group>
  );
}
