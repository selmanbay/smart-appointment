import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { renderWithTheme } from '../../test/renderWithTheme';
import { DayPicker } from './DayPicker';

function renderPicker(value: string | null) {
  const onChange = vi.fn();
  renderWithTheme(
    <DayPicker
      value={value}
      bookingWindow={{ firstDay: '2026-12-21', lastDay: '2027-01-01' }}
      onChange={onChange}
    />,
  );
  return onChange;
}

describe('DayPicker', () => {
  it('hands over the pressed day', async () => {
    const onChange = renderPicker(null);

    await userEvent.click(screen.getByRole('button', { name: 'Wednesday 23 December' }));

    expect(onChange).toHaveBeenCalledWith('2026-12-23');
  });

  it('opens on the week of the chosen day', () => {
    renderPicker('2026-12-29');

    expect(
      screen.getByRole('button', { name: 'Tuesday 29 December', pressed: true }),
    ).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Monday 21 December' })).not.toBeInTheDocument();
  });

  it('stays between today and the last bookable day', async () => {
    renderPicker(null);
    expect(screen.getByRole('button', { name: 'Previous week' })).toBeDisabled();

    await userEvent.click(screen.getByRole('button', { name: 'Next week' }));

    expect(screen.getByRole('button', { name: 'Friday 1 January' })).toBeEnabled();
    expect(screen.getByRole('button', { name: 'Saturday 2 January' })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Next week' })).toBeDisabled();
  });
});
