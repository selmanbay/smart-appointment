import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it } from 'vitest';
import { renderWithTheme } from '../../test/renderWithTheme';
import { ColorSchemeSwitch } from './ColorSchemeSwitch';

describe('ColorSchemeSwitch', () => {
  afterEach(() => {
    localStorage.clear();
  });

  it('turns dark mode on and off again', async () => {
    renderWithTheme(<ColorSchemeSwitch />);
    const darkMode = screen.getByRole('switch', { name: 'Dark mode' });
    expect(darkMode).not.toBeChecked();

    await userEvent.click(darkMode);
    expect(darkMode).toBeChecked();
    expect(document.documentElement).toHaveAttribute('data-mantine-color-scheme', 'dark');

    await userEvent.click(darkMode);
    expect(darkMode).not.toBeChecked();
    expect(document.documentElement).toHaveAttribute('data-mantine-color-scheme', 'light');
  });
});
