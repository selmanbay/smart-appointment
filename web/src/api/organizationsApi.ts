import { buildQuery, requestJson } from './httpClient';
import type {
  CreateOrganizationRequest,
  Organization,
  OrganizationPage,
  UpdateOrganizationRequest,
} from './types';

export interface OrganizationSearchParams {
  query?: string;
  isActive?: boolean;
  page?: number;
  size?: number;
}

/** UC-13: public profile of one organization. */
export async function getOrganization(organizationId: number): Promise<Organization> {
  return requestJson<Organization>(`/organizations/${String(organizationId)}`);
}

/** UC-16: paginated organization search for system admins. */
export async function listOrganizations(
  params: OrganizationSearchParams = {},
): Promise<OrganizationPage> {
  const query = buildQuery({
    query: params.query,
    isActive: params.isActive,
    page: params.page ?? 0,
    size: params.size ?? 20,
  });
  return requestJson<OrganizationPage>(`/organizations${query}`);
}

/** UC-16: create an organization and invite its owner account. */
export async function createOrganization(
  request: CreateOrganizationRequest,
): Promise<Organization> {
  return requestJson<Organization>('/organizations', {
    method: 'POST',
    body: request,
  });
}

/** UC-13 / UC-16: update profile, branding, owner or active flag. */
export async function updateOrganization(
  organizationId: number,
  request: UpdateOrganizationRequest,
): Promise<Organization> {
  return requestJson<Organization>(`/organizations/${String(organizationId)}`, {
    method: 'PATCH',
    body: request,
  });
}
