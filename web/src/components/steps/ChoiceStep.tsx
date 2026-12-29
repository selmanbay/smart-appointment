import { Button, Center, Group, Paper, Stack, Text, Title } from '@mantine/core';
import { useEffect, useRef, type ReactNode } from 'react';
import classes from './ChoiceStep.module.css';

interface ChoiceStepProps {
  stepNumber: number;
  title: string;
  /** What was chosen; null while the step is still open. */
  choice: string | null;
  /** Opens the step again; the page drops the choices after it. */
  onChange?: () => void;
  children: ReactNode;
}

/** One question of a sequence: open until it is answered, then one line with the answer. */
export function ChoiceStep({
  stepNumber,
  title,
  choice,
  onChange,
  children,
}: Readonly<ChoiceStepProps>): React.JSX.Element {
  const headingRef = useRef<HTMLHeadingElement>(null);
  // The page itself has the focus until the first answer.
  const isUntouched = useRef(stepNumber === 1);
  const isOpen = choice === null;

  useEffect(() => {
    if (!isOpen) {
      isUntouched.current = false;
    } else if (!isUntouched.current) {
      // The pressed button is gone, so keyboard and screen reader continue at the open question.
      headingRef.current?.focus();
    }
  }, [isOpen]);

  if (!isOpen) {
    return <AnsweredStep title={title} choice={choice} onChange={onChange} />;
  }
  return (
    <Paper withBorder p={{ base: 'md', sm: 'xl' }}>
      <Stack gap="lg">
        <Group gap="sm" wrap="nowrap">
          <Center w={30} h={30} bg="gray.2" flex="none" bdrs="xl">
            <Text fw={600} lh={1}>
              {stepNumber}
            </Text>
          </Center>
          <Title order={2} className={classes.heading} ref={headingRef} tabIndex={-1}>
            {title}
          </Title>
        </Group>
        {children}
      </Stack>
    </Paper>
  );
}

function AnsweredStep({
  title,
  choice,
  onChange,
}: Readonly<Pick<ChoiceStepProps, 'title' | 'choice' | 'onChange'>>): React.JSX.Element {
  return (
    <Paper withBorder px={{ base: 'md', sm: 'xl' }} py="sm">
      <Group justify="space-between" wrap="nowrap" gap="md">
        <Text>
          <Text span c="dimmed">
            {title}:
          </Text>{' '}
          <Text span fw={600}>
            {choice}
          </Text>
        </Text>
        <Button
          variant="default"
          size="sm"
          flex="none"
          aria-label={`Change ${title.toLowerCase()}`}
          onClick={onChange}
        >
          Change
        </Button>
      </Group>
    </Paper>
  );
}
