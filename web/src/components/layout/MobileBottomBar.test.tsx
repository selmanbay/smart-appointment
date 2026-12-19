import { screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { describe, expect, it } from 'vitest';
import { renderWithTheme } from '../../test/renderWithTheme';
import { MobileBottomBar } from './MobileBottomBar';
import { NAVIGATION } from './navigation';

describe('MobileBottomBar', () => {
  it('marks the active tab with aria-current="page"', () => {
    renderWithTheme(
      <MemoryRouter>
        <MobileBottomBar links={NAVIGATION.CUSTOMER} pathname="/appointments" />
      </MemoryRouter>,
    );

    expect(screen.getByRole('link', { name: 'Appointments' })).toHaveAttribute(
      'aria-current',
      'page',
    );
    expect(screen.getByRole('link', { name: 'Book' })).not.toHaveAttribute('aria-current');
    expect(screen.getByRole('link', { name: 'Profile' })).not.toHaveAttribute('aria-current');
  });
});
