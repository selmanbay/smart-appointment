# ADR-0019: Analytics counts appointments by scheduled start; occupancy uses capacity-weighted working time

- **Status:** Accepted
- **Date:** 2026-12-19
- **Feature:** [docs/features/analytics.md](../features/analytics.md)

## Context

UC-15 (getAnalytics) reports figures for a period `from`–`to`. SRS 2.6 defines the cancellation
rate, the no-show rate and the measured waiting time, and Eq. 2 defines occupancy as booked
duration over `T_avail`, but the SRS does not say which appointments belong to a period, how a
staff member with capacity above 1 counts, or what to show when nothing can be measured. The
contract also caps occupancy at 1.

## Decision

- An appointment belongs to the day it is **scheduled to start**, in the organization's time zone;
  both dates of the period are included. A rescheduled appointment is one row, so it is counted once
  (SRS 2.6).
- `booked` counts every appointment in the period, whatever its status; the cancellation rate is
  cancelled / booked and the no-show rate is no-shows / (booked − cancelled). A rate with nothing to
  divide by is 0.
- The measured wait is `t_start − max(t_check-in, s_i)`, floored at 0, over appointments whose
  service start was recorded. A missing check-in counts from the scheduled start.
- `T_avail` is the staff member's working time over the days of the period (breaks left out) times
  their **capacity**; occupancy is the scheduled duration of every appointment that was not
  cancelled divided by `T_avail`, capped at 1. Totals add up the booked and available time of all
  staff.
- `meanWaitMinutes`, `occupancy` and `meanRating` are `null` when there is nothing to measure them
  from. A period is at most 366 days.
- Only the organization's owner reads analytics and feedback (403 otherwise).
- Estimate accuracy replays Eq. 4 over each staff member's day as it was known at opening time:
  every appointment that was not cancelled is in the queue (no-shows were not known yet), `F_0` is
  the day's first working period. Each appointment's duration is the service's **current** learned
  duration, since earlier values are not stored. The error is the mean absolute difference between
  that estimate and the measured wait, over appointments whose service start was recorded.

## Consequences

- The figures are calculated on request from stored appointments; nothing new is stored.
- Occupancy of a staff member with capacity 2 is the share of their two parallel positions, so it
  stays comparable with capacity-1 staff.
- Future working-hour exceptions (UC-10) will need `T_avail` to subtract approved changes.

## Alternatives considered

- Count by booking time (`booked_at`): rejected, the owner asks about workload on given days, which
  is when the service happens.
- Leave occupancy uncapped: rejected, the contract defines it between 0 and 1.
