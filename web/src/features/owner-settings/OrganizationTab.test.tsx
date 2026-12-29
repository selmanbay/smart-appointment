import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { getOrganization, updateOrganization } from '../../api/organizationsApi';
import type { Organization } from '../../api/types';
import { renderWithTheme } from '../../test/renderWithTheme';
import { OrganizationTab } from './OrganizationTab';

vi.mock('../../api/organizationsApi', () => ({
  getOrganization: vi.fn(),
  updateOrganization: vi.fn(),
}));

const updateMock = vi.mocked(updateOrganization);

const NORTHBRIDGE: Organization = {
  organizationId: 1,
  name: 'Northbridge University',
  address: null,
  timezone: 'Asia/Nicosia',
  logoUrl: '/organizations/northbridge.svg',
  terminology: {},
  ownerName: null,
  isActive: true,
};

function renderTab(): void {
  renderWithTheme(
    <QueryClientProvider client={new QueryClient()}>
      <OrganizationTab organizationId={1} />
    </QueryClientProvider>,
  );
}

describe('OrganizationTab (UC-13)', () => {
  beforeEach(() => {
    vi.mocked(getOrganization).mockResolvedValue(NORTHBRIDGE);
    updateMock.mockReset();
    updateMock.mockResolvedValue(NORTHBRIDGE);
  });

  it('saves a new logo address only after Save', async () => {
    renderTab();
    const address = await screen.findByLabelText('Logo address');
    expect(screen.getByRole('button', { name: 'Save' })).toBeDisabled();

    await userEvent.clear(address);
    await userEvent.type(address, 'https://example.com/logo.png');
    expect(updateMock).not.toHaveBeenCalled();
    await userEvent.click(screen.getByRole('button', { name: 'Save' }));

    await waitFor(() => {
      expect(updateMock).toHaveBeenCalledWith(1, { logoUrl: 'https://example.com/logo.png' });
    });
  });

  it('does not save an address that is not https', async () => {
    renderTab();
    const address = await screen.findByLabelText('Logo address');

    await userEvent.clear(address);
    await userEvent.type(address, 'http://example.com/logo.png');

    expect(screen.getByRole('button', { name: 'Save' })).toBeDisabled();
  });
});
