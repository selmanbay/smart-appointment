# ADR-0022: The owner is told when a service is booked for the wrong duration

- **Status:** Proposed
- **Date:** 2026-12-22
- **Feature:** [analytics](../features/analytics.md)

## Context

The system already learns how long a service really takes and uses it to estimate the wait (SRS
2.6, ADR-0017). Slots keep the length the owner once typed in. When appointments take a little
longer than their slot, every one of them starts later than the one before it: the customers of the
late morning wait although nobody did anything wrong. The estimate tells them so, but nothing in
the product removes the cause. This is not in the SRS; it is an addition to UC-12 and UC-15.

## Decision

- `GET /organizations/{organizationId}/duration-suggestions` compares, per active service, the
  current duration with the one that fits the recorded service times. Owner only.
- Based on the completed appointments of the last **90 days** with a recorded start and end, at
  least **30** per service. Recording mistakes are left out: shorter than a tenth of the median or
  longer than three times the median.
- The recorded times are replayed with Eq. 4 through **three hours** of fully booked slots for one
  staff member who serves one customer at a time. One replay starts at every recorded time and goes
  on with the ones that followed it, so the result is the same on every request.
- The suggestion is the shortest duration, in steps of **five minutes**, at which no place in those
  three hours waits more than **five minutes** on average. There is none when the current duration
  is that good and no shorter one is, or when a slot would be longer than half of the three hours.
- The answer carries the mean wait at every place for both durations and so also how many
  appointments fit, because a longer slot costs places. The owner decides; accepting is the existing
  `PATCH /services/{serviceId}`. Appointments already booked keep their time.
- Nothing is stored and the waiting-time estimate itself is unchanged.

## Consequences

- A service that runs over is noticed without anybody reading a report.
- Suggestions change as appointments are completed. After a change they describe the same recorded
  times against the new duration.
- The replay assumes every slot is booked and customers arrive on time, so it shows the busy
  half-day and not the average day.
- Staff members are not told apart. Two people who need different times get one duration, as the
  data model has one duration per service.
- The four limits (90 days, 30 appointments, three hours, five minutes) are the team's choice and
  should be confirmed.

## Alternatives considered

- Suggest the learned duration itself: half of the appointments take longer than a typical one, so
  the delay would still build up.
- Suggest a fixed share, such as the 80th percentile: simple, but it does not say what the owner
  gains or gives up.
- The M/G/1 formula of `scripts/queueing/`: it describes random arrivals, not booked slots.
- Change the duration automatically: it changes how many people can be served, which is the owner's
  decision.
