import { AppShell, Box, Container, Group, Text } from '@mantine/core';
import { useMediaQuery } from '@mantine/hooks';
import { useQuery } from '@tanstack/react-query';
import { Outlet, useLocation } from 'react-router';
import { DEFAULT_ORGANIZATION_ID } from '../../api/httpClient';
import { getOrganization } from '../../api/organizationsApi';
import type { Account } from '../../api/types';
import { ColorSchemeSwitch } from '../color-scheme/ColorSchemeSwitch';
import { OrganizationLogo } from '../organization-logo/OrganizationLogo';
import { useSession } from '../session/SessionContext';
import { AccountMenu } from './AccountMenu';
import classes from './AppFrame.module.css';
import { MobileBottomBar } from './MobileBottomBar';
import { NAVIGATION, type NavigationLink } from './navigation';
import { TopNavigation } from './TopNavigation';

const PROFILE_PATH = '/profile';

/** "University · Services" on two lines reads better with the dot left on the first. */
function keepSeparatorsAtLineEnd(name: string): string {
  return name.replaceAll(' · ', '\u00a0· ');
}

export function AppFrame(): React.JSX.Element {
  const isMobile = useMediaQuery('(max-width: 48em)');
  const { account } = useSession();
  const { pathname } = useLocation();
  const links = account === null ? [] : NAVIGATION[account.role];

  return (
    <AppShell
      header={{ height: { base: 60, sm: 72 } }}
      footer={{
        height: 'calc(64px + env(safe-area-inset-bottom))',
        collapsed: !isMobile || links.length === 0,
      }}
      classNames={{ header: classes.header, main: classes.main, footer: classes.footer }}
    >
      <AppShell.Header px={{ base: 'md', sm: 40 }}>
        <FrameHeader links={links} pathname={pathname} />
      </AppShell.Header>
      <AppShell.Main>
        <Box className={classes.sheet}>
          <Outlet />
        </Box>
      </AppShell.Main>
      <AppShell.Footer hiddenFrom="sm">
        <MobileBottomBar links={links} pathname={pathname} />
      </AppShell.Footer>
    </AppShell>
  );
}

function FrameHeader({
  links,
  pathname,
}: Readonly<{ links: NavigationLink[]; pathname: string }>): React.JSX.Element {
  const { account } = useSession();
  const pageLinks = links.filter((link) => link.path !== PROFILE_PATH);
  return (
    <Container size={1160} h="100%" px={0}>
      <Group h="100%" justify="space-between" wrap="nowrap" gap="md">
        {account !== null && <OrganizationTitle account={account} />}
        <Box visibleFrom="sm" h="100%" display="flex">
          <TopNavigation links={pageLinks} pathname={pathname} />
        </Box>
        <Group gap="sm" wrap="nowrap" flex="none">
          <ColorSchemeSwitch />
          {account !== null && (
            <Box visibleFrom="sm">
              <AccountMenu account={account} />
            </Box>
          )}
        </Group>
      </Group>
    </Container>
  );
}

function OrganizationTitle({ account }: Readonly<{ account: Account }>): React.JSX.Element {
  const organizationId = account.organizationId ?? DEFAULT_ORGANIZATION_ID;
  const { data: organization } = useQuery({
    queryKey: ['organization', organizationId],
    queryFn: () => getOrganization(organizationId),
    enabled: account.role !== 'SYSTEM_ADMIN',
  });
  return (
    <Group gap="sm" wrap="nowrap" maw={{ sm: 270, lg: 380 }}>
      <OrganizationLogo logoUrl={organization?.logoUrl} />
      <Text
        fw={600}
        fz={{ base: 'sm', sm: 'md' }}
        lh={1.25}
        lineClamp={2}
        className={classes.organization}
      >
        {keepSeparatorsAtLineEnd(account.organizationName)}
      </Text>
    </Group>
  );
}
