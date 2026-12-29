import type { ReactNode } from 'react';
import classes from './Spotlight.module.css';

/** The one thing a screen is about, framed apart from the rest. At most one per screen. */
export function Spotlight({ children }: Readonly<{ children: ReactNode }>): React.JSX.Element {
  return <section className={classes.spotlight}>{children}</section>;
}
