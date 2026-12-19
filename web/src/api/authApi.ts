import { DEFAULT_ORGANIZATION_ID, requestJson, requestVoid } from './httpClient';
import type { Account, AuthResponse, LoginRequest, Organization, RegisterRequest } from './types';

interface RawAccount {
  userId: number;
  fullName: string;
  email: string;
  phone: string | null;
  role: Account['role'];
  organizationId: number | null;
  staffId: number | null;
}

interface RawAuthResponse {
  accessToken: string;
  tokenType: string;
  expiresInSeconds: number;
  account: RawAccount;
}

const DEFAULT_ORG_LABEL = 'Smart Appointment';

async function resolveOrganizationName(organizationId: number | null): Promise<string> {
  const targetId = organizationId ?? DEFAULT_ORGANIZATION_ID;
  try {
    const organization = await requestJson<Organization>(`/organizations/${String(targetId)}`);
    return organization.name;
  } catch {
    return DEFAULT_ORG_LABEL;
  }
}

async function toAccount(raw: RawAccount): Promise<Account> {
  const organizationName =
    raw.role === 'SYSTEM_ADMIN'
      ? 'System administration'
      : await resolveOrganizationName(raw.organizationId);
  return {
    userId: raw.userId,
    fullName: raw.fullName,
    email: raw.email,
    phone: raw.phone,
    role: raw.role,
    organizationId: raw.organizationId,
    staffId: raw.staffId,
    organizationName,
  };
}

/** UC-2: sign in with e-mail and password; sets the HttpOnly access cookie. */
export async function login(request: LoginRequest): Promise<AuthResponse> {
  const response = await requestJson<RawAuthResponse>('/auth/login', {
    method: 'POST',
    body: request,
  });
  return {
    ...response,
    account: await toAccount(response.account),
  };
}

/** UC-1: create a customer account and sign in immediately. */
export async function register(request: RegisterRequest): Promise<AuthResponse> {
  const response = await requestJson<RawAuthResponse>('/auth/register', {
    method: 'POST',
    body: request,
  });
  return {
    ...response,
    account: await toAccount(response.account),
  };
}

/** UC-2: clear the HttpOnly access cookie in the browser. */
export async function logout(): Promise<void> {
  await requestVoid('/auth/logout', { method: 'POST' });
}

/** UC-2: restore the signed-in account from the HttpOnly access cookie. */
export async function getCurrentAccount(): Promise<Account | null> {
  try {
    const raw = await requestJson<RawAccount>('/me');
    return await toAccount(raw);
  } catch {
    return null;
  }
}
