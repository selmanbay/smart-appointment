import { fireEvent } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { renderWithTheme } from '../../test/renderWithTheme';
import { OrganizationLogo } from './OrganizationLogo';

const LOGO_URL = '/organizations/northbridge.svg';

describe('OrganizationLogo', () => {
  it('shows the logo when there is one', () => {
    const { container } = renderWithTheme(<OrganizationLogo logoUrl={LOGO_URL} />);

    expect(container.querySelector('img')).toHaveAttribute('src', LOGO_URL);
  });

  it('shows nothing without a logo', () => {
    const { container } = renderWithTheme(<OrganizationLogo logoUrl={null} />);

    expect(container.querySelector('img')).toBeNull();
  });

  it('shows nothing when the logo cannot be loaded', () => {
    const { container } = renderWithTheme(<OrganizationLogo logoUrl={LOGO_URL} />);

    fireEvent.error(container.querySelector('img') ?? container);

    expect(container.querySelector('img')).toBeNull();
  });
});
