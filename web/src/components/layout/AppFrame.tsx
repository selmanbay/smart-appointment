import {
  ActionIcon,
  AppShell,
  Badge,
  Button,
  Divider,
  Group,
  NavLink,
  Stack,
  Text,
  useMantineTheme,
} from '@mantine/core';
import { useDisclosure, useMediaQuery } from '@mantine/hooks';
import { IconLayoutSidebarLeftCollapse, IconLayoutSidebarLeftExpand } from '@tabler/icons-react';
import { Link, Outlet, useLocation, useNavigate } from 'react-router';
import { ROLE_LABEL } from '../session/roleLabels';
import { useSession } from '../session/SessionContext';
import { MobileBottomBar } from './MobileBottomBar';
import { NAVIGATION, type NavigationLink } from './navigation';

export function AppFrame(): React.JSX.Element {
  const theme = useMantineTheme();
  const isMobile = useMediaQuery('(max-width: 48em)');
  const [isSidebarOpen, sidebar] = useDisclosure(true);
  const { account } = useSession();
  const { pathname } = useLocation();
  const links = account === null ? [] : NAVIGATION[account.role];
  const primaryLinks = links.filter((link) => link.path !== '/profile');
  const profileLink = links.find((link) => link.path === '/profile');

  return (
    <AppShell
      header={{ height: 56 }}
      navbar={{
        width: 240,
        breakpoint: 'sm',
        collapsed: { mobile: true, desktop: !isSidebarOpen },
      }}
      footer={{ height: 64, collapsed: !isMobile || links.length === 0 }}
      padding={{ base: 'md', sm: 'lg' }}
    >
      <AppShell.Header px={{ base: 'md', sm: 'lg' }}>
        <FrameHeader isSidebarOpen={isSidebarOpen} onToggleSidebar={sidebar.toggle} />
      </AppShell.Header>
      <AppShell.Navbar p="sm">
        <SidebarContent
          organizationName={account?.organizationName}
          primaryLinks={primaryLinks}
          profileLink={profileLink}
          pathname={pathname}
        />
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

function SidebarContent({
  organizationName,
  primaryLinks,
  profileLink,
  pathname,
}: Readonly<{
  organizationName?: string;
  primaryLinks: NavigationLink[];
  profileLink?: NavigationLink;
  pathname: string;
}>): React.JSX.Element {
  return (
    <Stack h="100%" justify="space-between">
      <Stack gap="xs">
        {organizationName !== undefined && (
          <Text size="xs" c="dimmed" px="sm" pb="xs">
            {organizationName}
          </Text>
        )}
        {primaryLinks.map((link) => (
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
      {profileLink !== undefined && (
        <Stack gap="xs">
          <Divider />
          <NavLink
            component={Link}
            to={profileLink.path}
            label={profileLink.label}
            leftSection={profileLink.icon}
            active={pathname === profileLink.path}
          />
        </Stack>
      )}
    </Stack>
  );
}

function SidebarToggle({
  isSidebarOpen,
  onToggleSidebar,
}: Readonly<{ isSidebarOpen: boolean; onToggleSidebar: () => void }>): React.JSX.Element {
  return (
    <ActionIcon
      variant="subtle"
      color="dark"
      visibleFrom="sm"
      onClick={onToggleSidebar}
      aria-label={isSidebarOpen ? 'Collapse navigation' : 'Expand navigation'}
    >
      {isSidebarOpen ? (
        <IconLayoutSidebarLeftCollapse size={18} />
      ) : (
        <IconLayoutSidebarLeftExpand size={18} />
      )}
    </ActionIcon>
  );
}

function FrameHeader({
  isSidebarOpen,
  onToggleSidebar,
}: Readonly<{ isSidebarOpen: boolean; onToggleSidebar: () => void }>): React.JSX.Element {
  const { account, signOut } = useSession();
  const navigate = useNavigate();
  const isStaffOrAdmin = account !== null && account.role !== 'CUSTOMER';
  const handleSignOut = (): void => {
    void signOut().then(() => {
      void navigate('/sign-in');
    });
  };
  return (
    <Group h="100%" justify="space-between" wrap="nowrap">
      <Group gap="sm" wrap="nowrap">
        <SidebarToggle isSidebarOpen={isSidebarOpen} onToggleSidebar={onToggleSidebar} />
        <Text fw={600} truncate>
          Smart Appointment
        </Text>
      </Group>
      {account !== null && (
        <Group gap="sm" wrap="nowrap">
          {isStaffOrAdmin && (
            <Badge hiddenFrom="sm" variant="light" color="gray">
              {ROLE_LABEL[account.role]}
            </Badge>
          )}
          <Text size="sm" visibleFrom="sm">
            {account.fullName}
          </Text>
          {isStaffOrAdmin && (
            <Text size="sm" c="dimmed" visibleFrom="sm">
              {ROLE_LABEL[account.role]}
            </Text>
          )}
          <Button variant="subtle" size="xs" visibleFrom="sm" onClick={handleSignOut}>
            Sign out
          </Button>
        </Group>
      )}
    </Group>
  );
}
