import { Group, Stack, Text, UnstyledButton } from '@mantine/core';
import { Link } from 'react-router';
import type { NavigationLink } from './navigation';

interface MobileBottomBarProps {
  links: NavigationLink[];
  pathname: string;
}

/** Android-style bottom navigation bar shown on mobile viewports. */
export function MobileBottomBar({
  links,
  pathname,
}: Readonly<MobileBottomBarProps>): React.JSX.Element {
  return (
    <Group h="100%" grow gap={0} px="xs" component="nav" aria-label="Primary navigation">
      {links.map((link) => {
        const isActive = pathname === link.path;
        return (
          <UnstyledButton
            key={link.path}
            component={Link}
            to={link.path}
            py={6}
            aria-current={isActive ? 'page' : undefined}
          >
            <Stack gap={2} align="center">
              <Text span c={isActive ? 'accent.7' : 'dimmed'} lh={1}>
                {link.icon}
              </Text>
              <Text size="xs" fw={isActive ? 600 : 400} c={isActive ? 'accent.7' : 'dimmed'}>
                {link.mobileLabel}
              </Text>
            </Stack>
          </UnstyledButton>
        );
      })}
    </Group>
  );
}
