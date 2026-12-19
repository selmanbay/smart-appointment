import {
  Badge,
  Box,
  Button,
  Collapse,
  Divider,
  Group,
  Stack,
  Text,
  UnstyledButton,
} from '@mantine/core';
import type { ReactNode } from 'react';
import { Panel } from '../../components/layout/Panel';

interface BookingStepProps {
  stepNumber: number;
  title: string;
  summary?: string;
  aside?: string;
  isOpen: boolean;
  isCompleted: boolean;
  canOpen: boolean;
  onOpen: () => void;
  children: ReactNode;
}

function StepTrailing({
  isOpen,
  isCompleted,
  aside,
}: Readonly<{ isOpen: boolean; isCompleted: boolean; aside?: string }>): React.JSX.Element | null {
  if (isOpen && aside !== undefined) {
    return (
      <Text size="xs" c="dimmed">
        {aside}
      </Text>
    );
  }
  if (!isOpen && isCompleted) {
    return (
      <Button component="span" variant="subtle" size="xs">
        Change
      </Button>
    );
  }
  return null;
}

/** Collapsible step card for the progressive booking sequence (Service -> Date -> Staff -> Time). */
export function BookingStep({
  stepNumber,
  title,
  summary,
  aside,
  isOpen,
  isCompleted,
  canOpen,
  onOpen,
  children,
}: Readonly<BookingStepProps>): React.JSX.Element {
  return (
    <Panel>
      <Stack gap={0}>
        <UnstyledButton disabled={!canOpen || isOpen} onClick={onOpen} w="100%">
          <Group justify="space-between" align="center" wrap="nowrap" gap="sm">
            <Group gap="sm" wrap="nowrap">
              <Badge
                color={isOpen || isCompleted ? 'accent' : 'gray'}
                variant={isOpen ? 'filled' : 'light'}
                circle
                size="lg"
              >
                {stepNumber}
              </Badge>
              <Stack gap={2}>
                <Text fw={600} size="md">
                  {title}
                </Text>
                {!isOpen && summary !== undefined && (
                  <Text size="sm" c="dimmed">
                    {summary}
                  </Text>
                )}
              </Stack>
            </Group>
            <StepTrailing isOpen={isOpen} isCompleted={isCompleted} aside={aside} />
          </Group>
        </UnstyledButton>
        <Collapse expanded={isOpen} transitionDuration={220}>
          <Box pt="md">
            <Divider mb="md" />
            {children}
          </Box>
        </Collapse>
      </Stack>
    </Panel>
  );
}
