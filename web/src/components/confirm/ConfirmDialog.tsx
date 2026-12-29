import { Button, Flex, Modal, Stack, Text } from '@mantine/core';
import { useState, type ReactNode } from 'react';
import { StatusChange, type StatusLabel } from './StatusChange';

export interface Confirmation {
  /** The action as a question that names who or what it is about. */
  title: string;
  subject?: string;
  before: StatusLabel;
  after: StatusLabel;
  /** Only what the user cannot see from the status change itself. */
  consequence?: string;
  keepLabel: string;
  confirmLabel: string;
  isDestructive: boolean;
}

interface ConfirmDialogProps {
  /** `null` closes the dialog. */
  confirmation: Confirmation | null;
  isSaving: boolean;
  onConfirm: () => void;
  onClose: () => void;
  onClosed?: () => void;
  children?: ReactNode;
}

/** Asked before every change of status, so one tap never cancels, completes or deactivates. */
export function ConfirmDialog({
  confirmation,
  isSaving,
  onConfirm,
  onClose,
  onClosed,
  children,
}: Readonly<ConfirmDialogProps>): React.JSX.Element {
  const [lastShown, setLastShown] = useState(confirmation);
  // The words stay in place while the dialog fades out.
  if (confirmation !== null && confirmation !== lastShown) {
    setLastShown(confirmation);
  }

  return (
    <Modal
      opened={confirmation !== null}
      onClose={onClose}
      onExitTransitionEnd={onClosed}
      closeOnClickOutside={!isSaving}
      closeOnEscape={!isSaving}
      withCloseButton={false}
      title={lastShown !== null && <Question {...lastShown} />}
      size={460}
      padding={28}
      centered
    >
      {lastShown !== null && (
        <Stack gap="lg">
          <StatusChange before={lastShown.before} after={lastShown.after} />
          {lastShown.consequence !== undefined && <Text>{lastShown.consequence}</Text>}
          {children}
          <ConfirmButtons
            confirmation={lastShown}
            isSaving={isSaving}
            onConfirm={onConfirm}
            onClose={onClose}
          />
        </Stack>
      )}
    </Modal>
  );
}

function Question({
  title,
  subject,
}: Readonly<Pick<Confirmation, 'title' | 'subject'>>): React.JSX.Element {
  return (
    <>
      {title}
      {subject !== undefined && (
        <Text span display="block" mt={6} c="dimmed">
          {subject}
        </Text>
      )}
    </>
  );
}

/** Enter keeps things as they are before a loss, and carries on with a routine step. */
function ConfirmButtons({
  confirmation,
  isSaving,
  onConfirm,
  onClose,
}: Readonly<{
  confirmation: Confirmation;
  isSaving: boolean;
  onConfirm: () => void;
  onClose: () => void;
}>): React.JSX.Element {
  const { isDestructive } = confirmation;
  return (
    <Flex direction={{ base: 'column-reverse', xs: 'row' }} gap="sm" justify="flex-end">
      <Button
        variant="default"
        size="md"
        disabled={isSaving}
        data-autofocus={isDestructive || undefined}
        onClick={onClose}
      >
        {confirmation.keepLabel}
      </Button>
      <Button
        color={isDestructive ? 'red' : 'accent'}
        size="md"
        loading={isSaving}
        data-autofocus={!isDestructive || undefined}
        onClick={onConfirm}
      >
        {confirmation.confirmLabel}
      </Button>
    </Flex>
  );
}
