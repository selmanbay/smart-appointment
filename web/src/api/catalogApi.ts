import {
  ApiError,
  buildQuery,
  DEFAULT_ORGANIZATION_ID,
  requestJson,
  requestVoid,
} from './httpClient';
import type {
  AppointmentRule,
  CreateStaffRequest,
  Service,
  ServiceRequest,
  StaffMember,
  UpdateServiceRequest,
  UpdateStaffRequest,
} from './types';

interface RawService {
  serviceId: number;
  organizationId: number;
  name: string;
  description: string | null;
  expectedDurationMinutes: number;
  learnedDurationMinutes: number | null;
  bufferMinutes: number;
  isActive: boolean;
}

function toService(raw: RawService): Service {
  return {
    serviceId: raw.serviceId,
    organizationId: raw.organizationId,
    name: raw.name,
    description: raw.description ?? '',
    durationMinutes: raw.expectedDurationMinutes,
    expectedDurationMinutes: raw.expectedDurationMinutes,
    learnedDurationMinutes: raw.learnedDurationMinutes,
    bufferMinutes: raw.bufferMinutes,
    isActive: raw.isActive,
  };
}

/** UC-3 / UC-11: active services offered by an organization. */
export async function listServices(
  organizationId: number = DEFAULT_ORGANIZATION_ID,
): Promise<Service[]> {
  const services = await requestJson<RawService[]>(
    `/organizations/${String(organizationId)}/services`,
  );
  return services.map(toService);
}

/** UC-11: add a service (owner). */
export async function createService(
  organizationId: number,
  request: ServiceRequest,
): Promise<Service> {
  const created = await requestJson<RawService>(
    `/organizations/${String(organizationId)}/services`,
    { method: 'POST', body: request },
  );
  return toService(created);
}

/** UC-11 / UC-12: edit or deactivate a service (owner). */
export async function updateService(
  serviceId: number,
  request: UpdateServiceRequest,
): Promise<Service> {
  const updated = await requestJson<RawService>(`/services/${String(serviceId)}`, {
    method: 'PATCH',
    body: request,
  });
  return toService(updated);
}

/** UC-12: booking and cancellation rules for a service; returns null when no rule is set. */
export async function getAppointmentRule(serviceId: number): Promise<AppointmentRule | null> {
  try {
    return await requestJson<AppointmentRule>(`/services/${String(serviceId)}/rule`);
  } catch (error) {
    if (error instanceof ApiError && error.status === 404) {
      return null;
    }
    throw error;
  }
}

/** UC-12: save booking and cancellation rules for a service (owner). */
export async function setAppointmentRule(
  serviceId: number,
  rule: AppointmentRule,
): Promise<AppointmentRule> {
  return requestJson<AppointmentRule>(`/services/${String(serviceId)}/rule`, {
    method: 'PUT',
    body: rule,
  });
}

/** UC-11: staff members of an organization (owner). */
export async function listStaff(
  organizationId: number,
  isActive?: boolean,
): Promise<StaffMember[]> {
  const query = buildQuery({ isActive });
  return requestJson<StaffMember[]>(`/organizations/${String(organizationId)}/staff${query}`);
}

/** UC-11: add a staff member and invite their account (owner). */
export async function createStaffMember(
  organizationId: number,
  request: CreateStaffRequest,
): Promise<StaffMember> {
  return requestJson<StaffMember>(`/organizations/${String(organizationId)}/staff`, {
    method: 'POST',
    body: request,
  });
}

/** UC-11 / UC-12: edit staff title, capacity or active flag (owner). */
export async function updateStaffMember(
  staffId: number,
  request: UpdateStaffRequest,
): Promise<StaffMember> {
  return requestJson<StaffMember>(`/staff/${String(staffId)}`, {
    method: 'PATCH',
    body: request,
  });
}

/** UC-11: replace the services a staff member provides (owner). */
export async function setStaffServices(staffId: number, serviceIds: number[]): Promise<void> {
  await requestVoid(`/staff/${String(staffId)}/services`, {
    method: 'PUT',
    body: { serviceIds },
  });
}
