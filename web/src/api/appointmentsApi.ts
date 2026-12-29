import { listServices } from './catalogApi';
import { buildQuery, requestJson } from './httpClient';
import type {
  Agenda,
  Appointment,
  AppointmentStatus,
  BookingRequest,
  PageInfo,
  RescheduleRequest,
  Slot,
  StaffOption,
  WorkingHours,
} from './types';

interface RawAppointment {
  appointmentId: number;
  organizationId: number;
  service: { serviceId: number; name: string };
  staff: { staffId: number; fullName: string; photoUrl: string | null };
  customer: { userId: number; fullName: string };
  start: string;
  end: string;
  status: AppointmentStatus;
  estimatedWaitMinutes: number | null;
  canCancel?: boolean;
  hasFeedback?: boolean;
}

interface RawAppointmentPage {
  content: RawAppointment[];
  page: PageInfo;
}

interface RawAgenda {
  date: string;
  staffId: number;
  workingHours: WorkingHours | null;
  appointments: RawAppointment[];
}

interface RawStaffOption {
  staffId: number;
  fullName: string;
  title: string | null;
  photoUrl: string | null;
  rank: number;
  isRecommended: boolean;
  recommendationReason: string | null;
  nextFreeSlot: string | null;
  estimatedWaitMinutes: number | null;
  bookedSlots: number;
  totalSlots: number;
  meanRating: number | null;
}

function toAppointment(raw: RawAppointment): Appointment {
  return {
    appointmentId: raw.appointmentId,
    organizationId: raw.organizationId,
    serviceId: raw.service.serviceId,
    serviceName: raw.service.name,
    staffId: raw.staff.staffId,
    staffName: raw.staff.fullName,
    staffPhotoUrl: raw.staff.photoUrl,
    customerName: raw.customer.fullName,
    start: raw.start,
    end: raw.end,
    status: raw.status,
    estimatedWaitMinutes: raw.estimatedWaitMinutes,
    canCancel: raw.canCancel ?? raw.status === 'BOOKED',
    hasFeedback: raw.hasFeedback ?? false,
  };
}

function toStaffOption(raw: RawStaffOption): StaffOption {
  return {
    staffId: raw.staffId,
    fullName: raw.fullName,
    title: raw.title ?? '',
    photoUrl: raw.photoUrl,
    nextFreeTime: raw.nextFreeSlot ?? '',
    estimatedWaitMinutes: raw.estimatedWaitMinutes,
    bookedSlots: raw.bookedSlots,
    totalSlots: raw.totalSlots,
    meanRating: raw.meanRating,
    isRecommended: raw.isRecommended,
    recommendationReason: raw.recommendationReason,
  };
}

function createIdempotencyKey(): string {
  return crypto.randomUUID();
}

export { listServices };

/** UC-18: staff who provide the service, ranked by estimated wait (SRS Eq. 4). */
export async function listStaffOptions(serviceId: number, date: string): Promise<StaffOption[]> {
  const query = buildQuery({ date });
  const options = await requestJson<RawStaffOption[]>(
    `/services/${String(serviceId)}/staff-recommendations${query}`,
  );
  return options.map(toStaffOption);
}

/** UC-3 / UC-4: free slots of one staff member for one service and day (SRS Eq. 1). */
export async function listSlots(staffId: number, serviceId: number, date: string): Promise<Slot[]> {
  const query = buildQuery({ serviceId, date });
  return requestJson<Slot[]>(`/staff/${String(staffId)}/slots${query}`);
}

/** UC-3: book an appointment under a staff row lock with an Idempotency-Key. */
export async function bookAppointment(request: BookingRequest): Promise<Appointment> {
  const created = await requestJson<RawAppointment>('/appointments', {
    method: 'POST',
    body: request,
    headers: { 'Idempotency-Key': createIdempotencyKey() },
  });
  return toAppointment(created);
}

/** UC-4: move an appointment to another slot atomically. */
export async function rescheduleAppointment(
  appointmentId: number,
  request: RescheduleRequest,
): Promise<Appointment> {
  const moved = await requestJson<RawAppointment>(
    `/appointments/${String(appointmentId)}/reschedule`,
    { method: 'POST', body: request },
  );
  return toAppointment(moved);
}

/** UC-5 / UC-14: cancel an appointment. */
export async function cancelAppointment(
  appointmentId: number,
  reason?: string,
): Promise<Appointment> {
  const body = reason !== undefined && reason.trim() !== '' ? { reason: reason.trim() } : {};
  const cancelled = await requestJson<RawAppointment>(
    `/appointments/${String(appointmentId)}/cancel`,
    { method: 'POST', body },
  );
  return toAppointment(cancelled);
}

/** UC-6: the signed-in customer's appointments for one scope. */
export async function listMyAppointments(
  scope: 'UPCOMING' | 'PAST' = 'UPCOMING',
): Promise<Appointment[]> {
  const query = buildQuery({ scope, page: 0, size: 50 });
  const page = await requestJson<RawAppointmentPage>(`/me/appointments${query}`);
  return page.content.map(toAppointment);
}

/** UC-8: a staff member's appointments and working hours for one day. */
export async function getStaffAgenda(staffId: number, date: string): Promise<Agenda> {
  const query = buildQuery({ date });
  const agenda = await requestJson<RawAgenda>(`/staff/${String(staffId)}/agenda${query}`);
  return {
    date: agenda.date,
    staffId: agenda.staffId,
    workingHours: agenda.workingHours,
    appointments: agenda.appointments.map(toAppointment),
  };
}

/** UC-8: record check-in, service start, completion or no-show (staff). */
export async function updateStatus(
  appointmentId: number,
  status: Exclude<AppointmentStatus, 'BOOKED' | 'CANCELLED'>,
): Promise<Appointment> {
  const updated = await requestJson<RawAppointment>(
    `/appointments/${String(appointmentId)}/status`,
    { method: 'POST', body: { status } },
  );
  return toAppointment(updated);
}

/** UC-14: organization team schedule for a day or week (owner). */
export async function listOrganizationAppointments(
  organizationId: number,
  from: string,
  to: string,
  staffId?: number,
): Promise<Appointment[]> {
  const query = buildQuery({ from, to, staffId });
  const appointments = await requestJson<RawAppointment[]>(
    `/organizations/${String(organizationId)}/appointments${query}`,
  );
  return appointments.map(toAppointment);
}
