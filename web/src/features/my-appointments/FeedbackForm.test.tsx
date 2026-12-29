import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import type { Appointment } from '../../api/types';
import { renderWithTheme } from '../../test/renderWithTheme';
import { FeedbackForm } from './FeedbackForm';
import { PastAppointment } from './PastAppointment';

const COMPLETED: Appointment = {
  appointmentId: 107,
  serviceName: 'Academic advising',
  staffName: 'Maya Chen',
  customerName: 'Alex Morgan',
  start: '2026-11-23T10:00:00.000Z',
  end: '2026-11-23T10:30:00.000Z',
  status: 'COMPLETED',
  estimatedWaitMinutes: 0,
  hasFeedback: false,
};

/** The visible star a user clicks; the radio input itself is hidden. */
function starLabel(stars: string): HTMLElement {
  const radio = screen.getByRole('radio', { name: stars });
  const label = document.querySelector<HTMLElement>(`label[for="${radio.id}"]`);
  if (label === null) {
    throw new Error(`No star label for ${stars}`);
  }
  return label;
}

describe('FeedbackForm (UC-7)', () => {
  it('sends the chosen rating and comment', async () => {
    const onSubmit = vi.fn();
    renderWithTheme(
      <FeedbackForm
        appointment={COMPLETED}
        isSaving={false}
        onSubmit={onSubmit}
        onClose={vi.fn()}
      />,
    );

    expect(screen.getByRole('button', { name: 'Send rating' })).toBeDisabled();
    await userEvent.click(starLabel('4'));
    await userEvent.type(screen.getByLabelText('Comment (optional)'), 'Very helpful');
    await userEvent.click(screen.getByRole('button', { name: 'Send rating' }));

    expect(onSubmit).toHaveBeenCalledWith({ rating: 4, comment: 'Very helpful' });
  });

  it('is closed when no appointment is being rated', () => {
    renderWithTheme(
      <FeedbackForm appointment={null} isSaving={false} onSubmit={vi.fn()} onClose={vi.fn()} />,
    );

    expect(screen.queryByText('Rate your appointment')).not.toBeInTheDocument();
  });
});

describe('PastAppointment rating', () => {
  it('offers a rating for a completed appointment without one', async () => {
    const onRate = vi.fn();
    renderWithTheme(<PastAppointment appointment={COMPLETED} onRate={onRate} />);

    await userEvent.click(screen.getByRole('button', { name: 'Rate appointment' }));

    expect(onRate).toHaveBeenCalledOnce();
  });

  it('does not offer a second rating', () => {
    renderWithTheme(
      <PastAppointment appointment={{ ...COMPLETED, hasFeedback: true }} onRate={vi.fn()} />,
    );

    expect(screen.getByText('Rated')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Rate appointment' })).not.toBeInTheDocument();
  });

  it('does not offer a rating before the appointment is completed', () => {
    renderWithTheme(
      <PastAppointment appointment={{ ...COMPLETED, status: 'NO_SHOW' }} onRate={vi.fn()} />,
    );

    expect(screen.queryByRole('button', { name: 'Rate appointment' })).not.toBeInTheDocument();
  });
});
