import type { AppointmentStatus } from '../api/types';

interface StatusStyle {
  label: string;
  color: string;
  variant?: 'filled';
}

/** The one name and colour of each appointment status. */
export const STATUS_STYLE: Record<AppointmentStatus, StatusStyle> = {
  BOOKED: { label: 'Booked', color: 'accent' },
  CHECKED_IN: { label: 'Checked in', color: 'yellow' },
  IN_SERVICE: { label: 'In service', color: 'accent', variant: 'filled' },
  COMPLETED: { label: 'Completed', color: 'gray' },
  CANCELLED: { label: 'Cancelled', color: 'red' },
  NO_SHOW: { label: 'No-show', color: 'red' },
};

/** Whether something can be booked: organizations and staff members. */
export const ACTIVITY_STYLE = {
  active: { label: 'Active', color: 'accent' },
  inactive: { label: 'Inactive', color: 'gray' },
} as const;
