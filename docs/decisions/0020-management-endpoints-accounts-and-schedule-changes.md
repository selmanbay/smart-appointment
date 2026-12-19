# ADR-0020: Invited accounts get a mailed temporary password; schedule changes are orchestrated in booking

- **Status:** Accepted
- **Date:** 2026-12-19
- **Feature:** [auth](../features/auth.md), [organization](../features/organization.md),
  [catalog](../features/catalog.md), [schedule](../features/schedule.md),
  [booking](../features/booking.md)

## Context

The contract defines the management operations of UC-9 to UC-16 (register, organizations, services,
staff, appointment rules, working hours, schedule change requests, team schedule). The SRS does not
say how an account created by the admin (owner) or the owner (staff) gets its first password, and
the feature dependencies already in place (`auth → catalog`, `booking → schedule`,
`booking → auth`) rule out the obvious wiring: catalog and organization cannot call auth, and
schedule cannot read appointments, without a package cycle (ArchUnit).

## Decision

- **First password:** creating an owner (createOrganization) or a staff member (createStaffMember)
  generates a random temporary password (12 random bytes, base64url), stores only its hash and
  e-mails it after commit. The invitation e-mail is not recorded in the `notification` table, whose
  `appt_id` is required; a failed delivery is logged.
- **Ports instead of cycles:** `common.security.CallerAccounts` gives any feature the caller's role,
  organization and staff id; `catalog.StaffAccounts` and `organization.OwnerAccounts` are
  implemented in auth. Auth now depends on organization, and notification on auth.
- **Owner reassignment** (`ownerUserId`, admin only) accepts only a CUSTOMER account; the previous
  owner becomes a CUSTOMER without an organization, so an organization has one owner.
- **Working hours and schedule changes live in booking**, which reads appointments and already
  depends on schedule. Schedule only validates and stores hours and requests.
  - setWorkingHours replaces the week (a day left out is a day off) only if no BOOKED or CHECKED_IN
    appointment that has not ended falls outside the new hours; otherwise 409 with those
    appointments, and nothing changes.
  - Approving a request locks the staff row (as booking does, ADR-0018), cancels the appointments
    outside the new shift whatever the cancellation deadline, e-mails their customers, and sets the
    day's start and end. A break that no longer fits is dropped; a day off becomes a working day.
  - `conflictingAppointmentCount` is computed on request, not stored.
- The team schedule (listOrganizationAppointments) leaves cancelled appointments out, like the
  staff agenda.

## Consequences

- No account is created with a known default password; the user needs the e-mail to sign in.
  There is no change-password endpoint yet, so the temporary password stays until one is added.
- An approved change rewrites the working hours themselves, so analytics `T_avail` (ADR-0019)
  uses the new hours for past days too.
- The owner can change hours directly when nothing conflicts; the request flow is needed only when
  bookings would be cancelled.

## Alternatives considered

- A fixed initial password or one chosen by the admin: rejected, it must be shared outside the
  system.
- A set-password link with a token: safer, but needs a token table and a web page; possible later.
- Store schedule changes as dated exceptions instead of editing the weekly hours: closer to
  "exception" in UC-10 but needs slot generation and analytics to read a second table.
