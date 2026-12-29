# ADR-0023: The wait is estimated from the distribution of the service times

- **Status:** Proposed
- **Date:** 2026-12-28
- **Feature:** [estimation](../features/estimation.md)
- **Changes:** the weight in ADR-0017 (Eq. 3); its fallback to the expected duration stays

## Context

Eq. 4 adds up mean durations. A service that sometimes takes 15 and sometimes 45 minutes has a mean
of 30 and fits its slot, so Eq. 4 answers "no wait" although every long appointment delays the next
one. It also treats every booked customer as certain to come. The supervisors asked on 2026-12-21
and 2026-12-28 how the arrival rate λ and the service rate μ are obtained, that the estimate adapts
to measured services, that nothing is estimated before there is data, that the distribution follows
the data, and that the owner may set the weight of the last service.

## Decision

**Learning (Eq. 3).** Each service keeps its number of completed appointments and three running
averages: of the duration, of its logarithm and of the squared logarithm. A completed appointment
moves them by the weight `max(1/n, α)`: the first ones count equally, later ones weigh α. Only the
time from service start to service end counts, never the waiting. Times below one minute or above
five times the usual duration are recording mistakes and are left out.

**Owner settings per organization.** α ("weight of the last service", 0.01 to 0.50, default 0.05)
and the number of completed services before estimates are shown (5 to 500, default 30). Until then
customers see no waiting time and staff are ordered by how full their day is.

**Rates.** μ = 60 / mean service minutes. λ = customers who came or are still expected (booked,
without cancellations and no-shows) / available working hours. Both are shown to the owner.

**Distribution.** Exponential below 30 measurements. From 30 on, the best of exponential, gamma and
lognormal by the Akaike criterion, computed from the running averages, so no history is read.

**Wait (Eq. 4).** For staff who serve one customer at a time, the finish time of each appointment is
kept as a distribution over whole minutes: `F_k = max(F_(k-1), s_k) + X_k` when customer k comes and
`F_(k-1)` when not, with the service's own no-show share. The estimate is the mean of
`max(0, F_(k-1) - s_k)`. A customer who has checked in is certain; a service that has started counts
with the time it still needs. A booking whose time is over without a check-in counts as a visit
that did not happen: it delays nobody and has no estimate. Staff who serve several at once keep Eq. 4 with means.

Analytics replays the past with the same code, so the reported error is the error of what customers
see. Estimates are still computed on request and not stored.

## Consequences

- A busy day no longer shows "no wait" only because the mean fits the slot.
- Checked against 3,000,000 simulated days (gamma, 10 % no-shows, eight half-hour bookings): at most
  0.1 minutes apart. One day takes about a millisecond.
- In 120 repetitions with 100 measured services of a gamma service (coefficient of variation 0.4, true
  mean wait 10.0 minutes) the error of the mean wait was 2.7 minutes, against 8.4 with means only and
  15.5 when the times are always taken as exponential. The numbers come from simulated services, not
  from a real organization.
- New columns on `organization` and `service` (`V3__waiting_estimate_learning.sql`); existing
  appointments are used to fill them.
- Differences between staff members, late arrivals and the time of day are not modelled.

## Alternatives considered

- M/M/1 or M/G/1 formulas: they describe customers who arrive at random and a queue that has settled.
  Appointments arrive on a schedule and the day starts empty.
- Simulation per request: same answer, but random and slower.
- A fixed α of 0.2: after many services the learned mean still moves by several minutes because of
  the last few customers.
- Estimate from the first appointment on: the first few services say little about the spread.
