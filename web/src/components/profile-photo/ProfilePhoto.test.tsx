import { fireEvent } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { renderWithTheme } from '../../test/renderWithTheme';
import { ProfilePhoto } from './ProfilePhoto';

const PHOTO_URL = '/staff/maya-chen.jpg';

describe('ProfilePhoto', () => {
  it('shows the photo when there is one', () => {
    const { container } = renderWithTheme(<ProfilePhoto photoUrl={PHOTO_URL} />);

    expect(container.querySelector('img')).toHaveAttribute('src', PHOTO_URL);
  });

  it('shows an empty profile without a photo', () => {
    const { container } = renderWithTheme(<ProfilePhoto photoUrl={null} />);

    expect(container.querySelector('img')).toBeNull();
    expect(container.querySelector('svg')).toBeInTheDocument();
  });

  it('shows the empty profile when the photo cannot be loaded', () => {
    const { container } = renderWithTheme(<ProfilePhoto photoUrl={PHOTO_URL} />);

    fireEvent.error(container.querySelector('img') ?? container);

    expect(container.querySelector('img')).toBeNull();
    expect(container.querySelector('svg')).toBeInTheDocument();
  });
});
