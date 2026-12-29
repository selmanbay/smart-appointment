import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { renderWithTheme } from '../../test/renderWithTheme';
import { ConfirmDialog, type Confirmation } from './ConfirmDialog';

const DEACTIVATION: Confirmation = {
  title: 'Deactivate Riverside College?',
  subject: 'Hannah Reid',
  before: { label: 'Active', color: 'accent' },
  after: { label: 'Inactive', color: 'gray' },
  consequence: 'No new bookings.',
  keepLabel: 'Keep active',
  confirmLabel: 'Deactivate',
  isDestructive: true,
};

function renderDialog(confirmation: Confirmation | null, isSaving = false) {
  const onConfirm = vi.fn();
  const onClose = vi.fn();
  renderWithTheme(
    <ConfirmDialog
      confirmation={confirmation}
      isSaving={isSaving}
      onConfirm={onConfirm}
      onClose={onClose}
    />,
  );
  return { onConfirm, onClose };
}

describe('ConfirmDialog', () => {
  it('names the change and its consequence', () => {
    renderDialog(DEACTIVATION);

    expect(
      screen.getByRole('dialog', { name: /^Deactivate Riverside College\?\s*Hannah Reid$/ }),
    ).toBeVisible();
    expect(screen.getByText('Active')).toBeInTheDocument();
    expect(screen.getByText('Inactive')).toBeInTheDocument();
    expect(screen.getByText('No new bookings.')).toBeInTheDocument();
  });

  it('confirms only through the confirm button', async () => {
    const { onConfirm, onClose } = renderDialog(DEACTIVATION);

    await userEvent.click(screen.getByRole('button', { name: 'Keep active' }));
    expect(onClose).toHaveBeenCalledOnce();
    expect(onConfirm).not.toHaveBeenCalled();

    await userEvent.click(screen.getByRole('button', { name: 'Deactivate' }));
    expect(onConfirm).toHaveBeenCalledOnce();
  });

  it('cannot be left while the change is being saved', async () => {
    const { onClose } = renderDialog(DEACTIVATION, true);

    expect(screen.getByRole('button', { name: 'Keep active' })).toBeDisabled();
    await userEvent.keyboard('{Escape}');

    expect(onClose).not.toHaveBeenCalled();
  });

  it('puts Enter on the safe answer before a loss and on the action otherwise', () => {
    renderDialog(DEACTIVATION);
    expect(screen.getByRole('button', { name: 'Keep active' })).toHaveAttribute('data-autofocus');

    renderDialog({ ...DEACTIVATION, title: 'Check in Alex Morgan?', isDestructive: false });
    expect(screen.getAllByRole('button', { name: 'Deactivate' })[1]).toHaveAttribute(
      'data-autofocus',
    );
  });

  it('stays closed without a question', () => {
    renderDialog(null);

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });
});
