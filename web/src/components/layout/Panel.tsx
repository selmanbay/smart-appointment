import { Paper } from '@mantine/core';
import type { ReactNode } from 'react';

/** A tinted block for controls that belong together. Lists and figures lie on the page itself. */
export function Panel({ children }: Readonly<{ children: ReactNode }>): React.JSX.Element {
  return (
    <Paper bg="gray.0" withBorder radius="lg" p={{ base: 'md', sm: 28 }}>
      {children}
    </Paper>
  );
}
