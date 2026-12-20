import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { login } from '../../api/authApi';
import type { Account, AuthResponse } from '../../api/types';
import { SessionContext, type Session } from '../../components/session/SessionContext';
import { renderWithTheme } from '../../test/renderWithTheme';
import { SignInPage } from './SignInPage';

vi.mock('../../api/authApi', () => ({ login: vi.fn() }));

const loginMock = vi.mocked(login);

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
      client={new QueryClient({ defaultOptions: { mutations: { retry: false } } })}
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
  });

  it('signs in with a simple demo login and its password 123456', async () => {
    const signIn = vi.fn();
    loginMock.mockResolvedValue(signedIn('ORGANIZATION_OWNER', 'owner@example.com'));
    renderSignIn(signIn);

    await userEvent.click(screen.getByRole('button', { name: /owner@example\.com/ }));

    expect(loginMock).toHaveBeenCalledWith(
      { email: 'owner@example.com', password: '123456' },
      expect.anything(),
    );
    expect(await screen.findByText('Analytics home')).toBeInTheDocument();
    expect(signIn).toHaveBeenCalledWith(account('ORGANIZATION_OWNER', 'owner@example.com'));
  });

  it('signs in with a named demo account and its own password', async () => {
    loginMock.mockResolvedValue(signedIn('CUSTOMER', 'alex.morgan@example.com'));
    renderSignIn();

    await userEvent.click(screen.getByRole('button', { name: /Alex Morgan/ }));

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

  it('shows why a sign-in failed and stays on the page', async () => {
    loginMock.mockRejectedValue(new Error('Invalid e-mail or password.'));
    renderSignIn();

    await userEvent.click(screen.getByRole('button', { name: /customer@example\.com/ }));

    expect(await screen.findByText('Sign-in failed')).toBeInTheDocument();
    expect(screen.getByText('Invalid e-mail or password.')).toBeInTheDocument();
    expect(screen.queryByText('Booking home')).not.toBeInTheDocument();
  });
});
