import type { ReactNode } from 'react';
import classes from './Rows.module.css';

interface RowsProps {
  children: ReactNode;
  isCompact?: boolean;
}

/** Entries of one list straight on their surface, parted by a hairline. */
export function Rows({ children, isCompact = false }: Readonly<RowsProps>): React.JSX.Element {
  return (
    <div className={classes.rows} data-compact={isCompact || undefined}>
      {children}
    </div>
  );
}
