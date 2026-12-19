import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import type { Appointment } from '../../api/types';
import { renderWithTheme } from '../../test/renderWithTheme';
import { CancelDialog } from './CancelDialog';

const BOOKED: Appointment = {
  appointmentId: 103,
  serviceId: 1,
  serviceName: 'Academic advising',
  staffId: 1,
  staffName: 'Maya Chen',
  customerName: 'Alex Morgan',
  start: '2026-12-22T10:00:00.000Z',
  end: '2026-12-22T10:30:00.000Z',
  status: 'BOOKED',
  estimatedWaitMinutes: 5,
  canCancel: true,
  hasFeedback: false,
};

describe('CancelDialog (UC-5)', () => {
  it('confirms cancellation with the optional reason', async () => {
    const onConfirm = vi.fn();
    renderWithTheme(
      <CancelDialog
        appointment={BOOKED}
        isSaving={false}
        onConfirm={onConfirm}
        onClose={vi.fn()}
      />,
    );

    await userEvent.type(screen.getByLabelText('Reason (optional)'), 'Schedule conflict');
    await userEvent.click(screen.getByRole('button', { name: 'Cancel appointment' }));

    expect(onConfirm).toHaveBeenCalledWith('Schedule conflict');
  });

  it('closes without cancelling when Keep appointment is clicked', async () => {
    const onClose = vi.fn();
    const onConfirm = vi.fn();
    renderWithTheme(
      <CancelDialog
        appointment={BOOKED}
        isSaving={false}
        onConfirm={onConfirm}
        onClose={onClose}
      />,
    );

    await userEvent.click(screen.getByRole('button', { name: 'Keep appointment' }));

    expect(onClose).toHaveBeenCalledOnce();
    expect(onConfirm).not.toHaveBeenCalled();
  });
});
