import { Badge, VisuallyHidden } from '@mantine/core';
import classes from './StatusChange.module.css';

export interface StatusLabel {
  label: string;
  color: string;
}

/** What it is now, and what it becomes: one line from the old state to the new. */
export function StatusChange({
  before,
  after,
}: Readonly<{ before: StatusLabel; after: StatusLabel }>): React.JSX.Element {
  return (
    <div className={classes.change}>
      <Badge color={before.color} size="xl" flex="none">
        {before.label}
      </Badge>
      <span className={classes.way} />
      <VisuallyHidden>becomes</VisuallyHidden>
      <Badge color={after.color} size="xl" flex="none">
        {after.label}
      </Badge>
    </div>
  );
}
