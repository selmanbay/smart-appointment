import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { login } from '../../api/authApi';
import { listServices } from '../../api/catalogApi';
import { getOrganization } from '../../api/organizationsApi';
import type { Account, AuthResponse, Organization, Service } from '../../api/types';
import { SessionContext, type Session } from '../../components/session/SessionContext';
import { renderWithTheme } from '../../test/renderWithTheme';
import { SignInPage } from './SignInPage';

vi.mock('../../api/authApi', () => ({ login: vi.fn() }));
vi.mock('../../api/catalogApi', () => ({ listServices: vi.fn() }));
vi.mock('../../api/organizationsApi', () => ({ getOrganization: vi.fn() }));

const loginMock = vi.mocked(login);
const getOrganizationMock = vi.mocked(getOrganization);

const NORTHBRIDGE: Organization = {
  organizationId: 1,
  name: 'Northbridge University · Student Services',
  address: 'Student Centre, Floor 2',
  timezone: 'Asia/Nicosia',
  logoUrl: null,
  terminology: {},
  ownerName: null,
  isActive: true,
};

const ADVISING: Service = {
  serviceId: 1,
  organizationId: 1,
  name: 'Academic advising',
  description: '',
  durationMinutes: 30,
  expectedDurationMinutes: 30,
  learnedDurationMinutes: null,
  bufferMinutes: 0,
  isActive: true,
};

function account(role: Account['role'], email: string): Account {
  return {
    userId: 1,
    fullName: 'Demo Account',
    email,
    phone: null,
    role,
    organizationId: null,
    staffId: null,
    organizationName: 'Northbridge University · Student Services',
  };
}

function signedIn(role: Account['role'], email: string): AuthResponse {
  return {
    accessToken: 'token',
    tokenType: 'Bearer',
    expiresInSeconds: 28800,
    account: account(role, email),
  };
}

function renderSignIn(signIn = vi.fn()): void {
  const session: Session = { account: null, isLoading: false, signIn, signOut: vi.fn() };
  renderWithTheme(
    <QueryClientProvider
      client={
        new QueryClient({
          defaultOptions: { mutations: { retry: false }, queries: { retry: false } },
        })
      }
    >
      <SessionContext.Provider value={session}>
        <MemoryRouter initialEntries={['/sign-in']}>
          <Routes>
            <Route path="/sign-in" element={<SignInPage />} />
            <Route path="/book" element={<p>Booking home</p>} />
            <Route path="/analytics" element={<p>Analytics home</p>} />
          </Routes>
        </MemoryRouter>
      </SessionContext.Provider>
    </QueryClientProvider>,
  );
}

describe('SignInPage (UC-2)', () => {
  beforeEach(() => {
    loginMock.mockReset();
    getOrganizationMock.mockReset();
    getOrganizationMock.mockResolvedValue(NORTHBRIDGE);
    vi.mocked(listServices).mockResolvedValue([ADVISING]);
  });

  it('names the organization and its address', async () => {
    renderSignIn();

    expect(await screen.findByText(NORTHBRIDGE.name)).toBeInTheDocument();
    expect(screen.getByText('Student Centre, Floor 2')).toBeInTheDocument();
  });

  it('says what can be booked', async () => {
    renderSignIn();

    expect(await screen.findByText('Academic advising')).toBeInTheDocument();
    expect(screen.getByText('30 min')).toBeInTheDocument();
  });

  it('shows the product name when the organization cannot be loaded', async () => {
    getOrganizationMock.mockRejectedValue(new Error('Service unavailable'));
    renderSignIn();

    expect(await screen.findByText('Smart Appointment')).toBeInTheDocument();
    expect(screen.getByLabelText(/E-mail/)).toBeInTheDocument();
  });

  it('signs in as the demo owner with one click', async () => {
    const signIn = vi.fn();
    loginMock.mockResolvedValue(signedIn('ORGANIZATION_OWNER', 'hannah.reid@example.com'));
    renderSignIn(signIn);

    await userEvent.click(screen.getByRole('button', { name: 'Organization owner' }));

    expect(loginMock).toHaveBeenCalledWith(
      { email: 'hannah.reid@example.com', password: 'demo-password-2026' },
      expect.anything(),
    );
    expect(await screen.findByText('Analytics home')).toBeInTheDocument();
    expect(signIn).toHaveBeenCalledWith(account('ORGANIZATION_OWNER', 'hannah.reid@example.com'));
  });

  it('signs in as the demo customer with one click', async () => {
    loginMock.mockResolvedValue(signedIn('CUSTOMER', 'alex.morgan@example.com'));
    renderSignIn();

    await userEvent.click(screen.getByRole('button', { name: 'Customer' }));

    expect(loginMock).toHaveBeenCalledWith(
      { email: 'alex.morgan@example.com', password: 'demo-password-2026' },
      expect.anything(),
    );
    expect(await screen.findByText('Booking home')).toBeInTheDocument();
  });

  it('sends the typed e-mail without surrounding spaces', async () => {
    loginMock.mockResolvedValue(signedIn('CUSTOMER', 'customer@example.com'));
    renderSignIn();

    await userEvent.type(screen.getByLabelText(/E-mail/), '  customer@example.com ');
    await userEvent.type(screen.getByLabelText(/^Password/), '123456');
    await userEvent.click(screen.getByRole('button', { name: 'Sign in' }));

    expect(loginMock).toHaveBeenCalledWith(
      { email: 'customer@example.com', password: '123456' },
      expect.anything(),
    );
  });

  it('keeps Sign in disabled until both fields are filled', async () => {
    renderSignIn();
    const signInButton = screen.getByRole('button', { name: 'Sign in' });

    await userEvent.type(screen.getByLabelText(/E-mail/), 'customer@example.com');
    expect(signInButton).toBeDisabled();

    await userEvent.type(screen.getByLabelText(/^Password/), '123456');
    expect(signInButton).toBeEnabled();
  });

  it('shows why a sign-in failed and stays on the page', async () => {
    loginMock.mockRejectedValue(new Error('Invalid e-mail or password.'));
    renderSignIn();

    await userEvent.click(screen.getByRole('button', { name: 'Customer' }));

    expect(await screen.findByText('Sign-in failed')).toBeInTheDocument();
    expect(screen.getByText('Invalid e-mail or password.')).toBeInTheDocument();
    expect(screen.queryByText('Booking home')).not.toBeInTheDocument();
  });
});
