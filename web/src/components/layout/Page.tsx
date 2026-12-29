import { Container, Flex, Group, Stack, Text, Title } from '@mantine/core';
import type { ReactNode } from 'react';

interface PageProps {
  title: string;
  subtitle?: string;
  /** Stands before the title, e.g. whose day it is. */
  picture?: ReactNode;
  actions?: ReactNode;
  /** One task at a time reads better in a narrow column. */
  isNarrow?: boolean;
  children: ReactNode;
}

/** Every screen starts with Page so titles and spacing match (UI_GUIDELINES section 5). */
export function Page({
  title,
  subtitle,
  picture,
  actions,
  isNarrow = false,
  children,
}: Readonly<PageProps>): React.JSX.Element {
  return (
    <Container size={isNarrow ? 880 : 1160} px={0}>
      <Flex direction="column" gap={{ base: 24, sm: 36 }}>
        <Group justify="space-between" align="center" gap="md">
          <Group gap="md" wrap="nowrap">
            {picture}
            <Stack gap={6}>
              <Title order={1} fz={{ base: 28, sm: 38 }} lts="-0.02em" lh={1.1}>
                {title}
              </Title>
              {subtitle !== undefined && <Text c="dimmed">{subtitle}</Text>}
            </Stack>
          </Group>
          {actions}
        </Group>
        <Flex direction="column" gap={{ base: 36, sm: 48 }}>
          {children}
        </Flex>
      </Flex>
    </Container>
  );
}
