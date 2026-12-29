import type { Appointment } from '../../api/types';

/** The estimate means something only until the service starts. */
export function isStillWaiting(appointment: Appointment): boolean {
  return appointment.status === 'BOOKED' || appointment.status === 'CHECKED_IN';
}

/** Still something to do for the staff member (SRS 2.5: the other statuses are final). */
export function isStillOpen(appointment: Appointment): boolean {
  return isStillWaiting(appointment) || appointment.status === 'IN_SERVICE';
}
