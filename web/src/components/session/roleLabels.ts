import type { Role } from '../../api/types';

/** How each role is named in the interface. */
export const ROLE_LABEL: Record<Role, string> = {
  CUSTOMER: 'Customer',
  STAFF: 'Staff',
  ORGANIZATION_OWNER: 'Organization owner',
  SYSTEM_ADMIN: 'System admin',
};
