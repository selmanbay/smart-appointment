import { UnstyledButton } from '@mantine/core';
import { Link } from 'react-router';
import type { NavigationLink } from './navigation';
import classes from './TopNavigation.module.css';

interface TopNavigationProps {
  links: NavigationLink[];
  pathname: string;
}

/** The signed-in person's pages in the header; phones use the bottom bar instead. */
export function TopNavigation({
  links,
  pathname,
}: Readonly<TopNavigationProps>): React.JSX.Element {
  return (
    <nav className={classes.links} aria-label="Main">
      {links.map((link) => {
        const isActive = pathname === link.path;
        return (
          <UnstyledButton
            key={link.path}
            component={Link}
            to={link.path}
            variant="tab"
            className={classes.link}
            aria-current={isActive ? 'page' : undefined}
          >
            {link.icon}
            {link.label}
          </UnstyledButton>
        );
      })}
    </nav>
  );
}
