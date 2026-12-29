import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { updateStaffMember } from '../../api/catalogApi';
import type { StaffMember } from '../../api/types';
import { renderWithTheme } from '../../test/renderWithTheme';
import { EditStaffModal } from './EditStaffModal';

vi.mock('../../api/catalogApi', () => ({ updateStaffMember: vi.fn() }));

const updateMock = vi.mocked(updateStaffMember);

const MAYA: StaffMember = {
  staffId: 1,
  userId: 2,
  fullName: 'Maya Chen',
  title: 'Academic advisor',
  photoUrl: '/staff/maya-chen.jpg',
  capacity: 1,
  serviceIds: [1],
  isActive: true,
};

function renderModal(): void {
  renderWithTheme(
    <QueryClientProvider client={new QueryClient()}>
      <EditStaffModal organizationId={1} member={MAYA} onClose={vi.fn()} />
    </QueryClientProvider>,
  );
}

describe('EditStaffModal (UC-11)', () => {
  beforeEach(() => {
    updateMock.mockReset();
    updateMock.mockResolvedValue(MAYA);
  });

  it('saves a new photo address only after Save', async () => {
    renderModal();
    expect(screen.getByRole('button', { name: 'Save' })).toBeDisabled();

    const address = screen.getByLabelText('Photo address');
    await userEvent.clear(address);
    await userEvent.type(address, '/staff/new-photo.jpg');
    expect(updateMock).not.toHaveBeenCalled();
    await userEvent.click(screen.getByRole('button', { name: 'Save' }));

    await waitFor(() => {
      expect(updateMock).toHaveBeenCalledWith(1, {
        photoUrl: '/staff/new-photo.jpg',
        title: 'Academic advisor',
        capacity: 1,
      });
    });
  });

  it('removes the photo', async () => {
    renderModal();

    await userEvent.click(screen.getByRole('button', { name: 'Remove photo' }));
    await userEvent.click(screen.getByRole('button', { name: 'Save' }));

    await waitFor(() => {
      expect(updateMock).toHaveBeenCalledWith(1, expect.objectContaining({ photoUrl: '' }));
    });
  });

  it('accepts only https addresses', async () => {
    renderModal();
    const address = screen.getByLabelText('Photo address');
    await userEvent.clear(address);

    await userEvent.type(address, 'http://example.com/maya.jpg');
    expect(screen.getByText('Enter an address that starts with https://')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Save' })).toBeDisabled();

    await userEvent.clear(address);
    await userEvent.type(address, 'https://example.com/maya.jpg');
    expect(screen.getByRole('button', { name: 'Save' })).toBeEnabled();
  });
});
