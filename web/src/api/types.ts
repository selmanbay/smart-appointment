// Domain types shared by the API client and the screens. They mirror api/openapi.yaml and SRS Table 9.

export type Role = 'CUSTOMER' | 'STAFF' | 'ORGANIZATION_OWNER' | 'SYSTEM_ADMIN';

export type AppointmentStatus =
  'BOOKED' | 'CHECKED_IN' | 'IN_SERVICE' | 'COMPLETED' | 'CANCELLED' | 'NO_SHOW';

export interface Account {
  userId: number;
  fullName: string;
  role: Role;
  organizationName: string;
}

export interface Service {
  serviceId: number;
  name: string;
  description: string;
  durationMinutes: number;
}

export interface StaffOption {
  staffId: number;
  fullName: string;
  title: string;
  nextFreeTime: string;
  estimatedWaitMinutes: number;
  bookedSlots: number;
  totalSlots: number;
  meanRating: number | null;
  isRecommended: boolean;
}

export interface Slot {
  start: string;
  end: string;
  remainingCapacity: number;
}

export interface Appointment {
  appointmentId: number;
  serviceName: string;
  staffName: string;
  customerName: string;
  start: string;
  end: string;
  status: AppointmentStatus;
  estimatedWaitMinutes: number;
  hasFeedback: boolean;
}

export interface BookingRequest {
  serviceId: number;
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
