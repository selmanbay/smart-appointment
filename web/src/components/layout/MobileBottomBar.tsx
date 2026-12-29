import { UnstyledButton } from '@mantine/core';
import { Link } from 'react-router';
import classes from './MobileBottomBar.module.css';
import type { NavigationLink } from './navigation';

interface MobileBottomBarProps {
  links: NavigationLink[];
  pathname: string;
}

/** The signed-in person's pages on phones; wider screens use the tabs in the header. */
export function MobileBottomBar({
  links,
  pathname,
}: Readonly<MobileBottomBarProps>): React.JSX.Element {
  return (
    <nav className={classes.bar} aria-label="Primary navigation">
      {links.map((link) => (
        <UnstyledButton
          key={link.path}
          component={Link}
          to={link.path}
          variant="tab"
          className={classes.link}
          aria-current={pathname === link.path ? 'page' : undefined}
        >
          {link.icon}
          {link.mobileLabel}
        </UnstyledButton>
      ))}
    </nav>
  );
}
