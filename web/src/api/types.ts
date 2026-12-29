// Domain types shared by the API client and the screens. They mirror api/openapi.yaml and SRS Table 9.

export type Role = 'CUSTOMER' | 'STAFF' | 'ORGANIZATION_OWNER' | 'SYSTEM_ADMIN';

export type AppointmentStatus =
  'BOOKED' | 'CHECKED_IN' | 'IN_SERVICE' | 'COMPLETED' | 'CANCELLED' | 'NO_SHOW';

export type ScheduleChangeStatus = 'PENDING' | 'APPROVED' | 'REJECTED';

export interface PageInfo {
  page: number;
  size: number;
  totalElements: number;
  totalPages: number;
}

export interface FieldError {
  field: string;
  message: string;
}

export interface ProblemDetail {
  type?: string;
  title: string;
  status: number;
  detail?: string;
  instance?: string;
  code?: string;
  errors?: FieldError[];
  conflictingAppointments?: Appointment[];
}

export interface Account {
  userId: number;
  fullName: string;
  email?: string;
  phone?: string | null;
  role: Role;
  organizationId?: number | null;
  staffId?: number | null;
  organizationName: string;
}

export interface LoginRequest {
  email: string;
  password: string;
}

export interface RegisterRequest {
  fullName: string;
  email: string;
  phone?: string;
  password: string;
}

export interface AuthResponse {
  accessToken: string;
  tokenType: string;
  expiresInSeconds: number;
  account: Account;
}

export interface Organization {
  organizationId: number;
  name: string;
  address: string | null;
  timezone: string;
  logoUrl: string | null;
  terminology: Record<string, string>;
  ownerName: string | null;
  isActive: boolean;
}

export interface OrganizationPage {
  content: Organization[];
  page: PageInfo;
}

export interface CreateOrganizationRequest {
  name: string;
  address?: string;
  timezone: string;
  owner: {
    fullName: string;
    email: string;
  };
}

export interface UpdateOrganizationRequest {
  name?: string;
  address?: string;
  timezone?: string;
  logoUrl?: string;
  terminology?: Record<string, string>;
  ownerUserId?: number;
  isActive?: boolean;
}

export interface Service {
  serviceId: number;
  organizationId?: number;
  name: string;
  description: string;
  durationMinutes: number;
  expectedDurationMinutes?: number;
  learnedDurationMinutes?: number | null;
  bufferMinutes?: number;
  isActive?: boolean;
}

export interface ServiceRequest {
  name: string;
  description?: string;
  expectedDurationMinutes: number;
  bufferMinutes?: number;
}

export interface UpdateServiceRequest {
  name?: string;
  description?: string;
  expectedDurationMinutes?: number;
  bufferMinutes?: number;
  isActive?: boolean;
}

export interface AppointmentRule {
  maxAdvanceDays: number | null;
  minLeadHours: number | null;
  cancelDeadlineHours: number | null;
  maxActivePerUser: number | null;
}

export interface StaffMember {
  staffId: number;
  userId: number;
  fullName: string;
  title: string | null;
  /** An https address or a path on this site; null shows initials. */
  photoUrl: string | null;
  capacity: number;
  isActive: boolean;
  serviceIds: number[];
}

export interface CreateStaffRequest {
  fullName: string;
  email: string;
  title?: string;
  capacity?: number;
}

export interface UpdateStaffRequest {
  title?: string;
  /** Empty text removes the picture. */
  photoUrl?: string;
  capacity?: number;
  isActive?: boolean;
}

export interface WorkingHours {
  dayOfWeek: number;
  startTime: string;
  endTime: string;
  breakStart?: string | null;
  breakEnd?: string | null;
}

export interface ScheduleChangeRequestInput {
  dayOfWeek: number;
  newStartTime: string;
  newEndTime: string;
}

export interface ScheduleChangeRequest {
  requestId: number;
  staffId: number;
  staffName: string;
  dayOfWeek: number;
  newStartTime: string;
  newEndTime: string;
  requestedAt: string;
  status: ScheduleChangeStatus;
  decidedAt: string | null;
  conflictingAppointmentCount: number;
}

export interface StaffOption {
  staffId: number;
  fullName: string;
  title: string;
  photoUrl: string | null;
  nextFreeTime: string;
  /** Null until the service has enough completed appointments. */
  estimatedWaitMinutes: number | null;
  bookedSlots: number;
  totalSlots: number;
  meanRating: number | null;
  isRecommended: boolean;
  recommendationReason?: string | null;
}

export interface Slot {
  start: string;
  end: string;
  remainingCapacity: number;
  estimatedWaitMinutes?: number | null;
}

export interface Appointment {
  appointmentId: number;
  organizationId?: number;
  serviceId?: number;
  serviceName: string;
  staffId?: number;
  staffName: string;
  staffPhotoUrl?: string | null;
  customerName: string;
  start: string;
  end: string;
  status: AppointmentStatus;
  estimatedWaitMinutes: number | null;
  canCancel?: boolean;
  hasFeedback: boolean;
}

export interface Agenda {
  date: string;
  staffId: number;
  workingHours: WorkingHours | null;
  appointments: Appointment[];
}

export interface BookingRequest {
  serviceId: number;
  staffId: number;
  start: string;
}

export interface RescheduleRequest {
  staffId: number;
  start: string;
}

/** UC-7: a rating from 1 to 5 and an optional comment of at most 1000 characters. */
export interface FeedbackRequest {
  rating: number;
  comment?: string;
}

export interface Feedback {
  feedbackId: number;
  appointmentId: number;
  staffName: string;
  serviceName: string;
  rating: number;
  comment: string | null;
  createdAt: string;
}

/** F10 figures for one period. Rates and occupancy are shares between 0 and 1 (SRS 2.6, Eq. 2). */
export interface AnalyticsFigures {
  booked: number;
  completed: number;
  cancelled: number;
  noShows: number;
  cancellationRate: number;
  noShowRate: number;
  meanWaitMinutes: number | null;
  occupancy: number | null;
  meanRating: number | null;
  /** SRS Eq. 4 estimate over the appointments whose wait was measured. */
  meanEstimatedWaitMinutes: number | null;
  /** Mean absolute difference between that estimate and the measured wait. */
  meanEstimationErrorMinutes: number | null;
  /** λ: customers who came or are expected, per hour of working time. */
  arrivalsPerHour: number | null;
  /** μ: 60 divided by the mean measured service time. */
  servicesPerHour: number | null;
}

export interface StaffAnalytics extends AnalyticsFigures {
  staffId: number;
  fullName: string;
}

export interface Analytics {
  from: string;
  to: string;
  total: AnalyticsFigures;
  byStaff: StaffAnalytics[];
}

/** A service duration and the mean wait at each place of a fully booked run (ADR-0022). */
export interface DurationOption {
  durationMinutes: number;
  meanWaitMinutesByPosition: number[];
}

export interface DurationSuggestion {
  serviceId: number;
  serviceName: string;
  measuredAppointments: number;
  measuredDays: number;
  medianDurationMinutes: number;
  runMinutes: number;
  current: DurationOption;
  suggested: DurationOption;
}

export type DurationDistribution = 'EXPONENTIAL' | 'GAMMA' | 'LOGNORMAL';

export interface WaitingEstimateSettings {
  /** Share of the last completed service in the learned duration, 0.01 to 0.5. */
  lastServiceWeight: number;
  /** Completed services needed before a service shows estimates, 5 to 500. */
  trainingServices: number;
}

export interface ServiceLearning {
  serviceId: number;
  serviceName: string;
  completedServices: number;
  isEstimateReady: boolean;
  meanDurationMinutes: number | null;
  servicesPerHour: number | null;
  distribution: DurationDistribution | null;
  noShowRate: number;
}

export interface WaitingEstimate extends WaitingEstimateSettings {
  services: ServiceLearning[];
}
