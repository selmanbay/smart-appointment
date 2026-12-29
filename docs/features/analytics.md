# Workload and analytics

## Scope

| | |
|---|---|
| SRS | F10 |
| Use cases | UC-15, UC-12 (duration suggestion, ADR-0022) |
| Backend | `backend/src/main/java/com/smartappointment/analytics/` |
| Web | `web/src/features/team-schedule/` (summary), `web/src/features/analytics/` |
| Android | — |

## Status

Testing

## Open questions

- [ ] Should the system admin also read an organization's analytics? Now only its owner can (team).
- [ ] Accept ADR-0022: 90 days, 30 appointments, three booked hours and a mean wait of at most five minutes (team).
- [ ] Accept ADR-0019 (period, occupancy and estimate accuracy rules) (team).
- [x] Should pytest for `scripts/queueing/` run in CI? Yes: `CI / queueing` runs it when `scripts/queueing/` changes (2026-12-21 platform log).

## Log

### 2026-12-28 · baris · backend, api

- **Done:** λ (`arrivalsPerHour`) and μ (`servicesPerHour`) in total and per staff member. The estimate accuracy replays the calculation customers see (ADR-0023).
- **Refs:** ADR-0023, UC-15, SRS Eq. 2 and Eq. 4

### 2026-12-22 · baris · web, backend, api

- **Done:** Duration suggestion: the owner sees which service is booked for the wrong time, the longest wait now and with the suggested duration, and how many appointments that costs. Accepting it asks first, then changes the service, and can be taken back from the message that follows. New endpoint `listDurationSuggestions` (additive), calculated on request from the recorded service times; the waiting-time estimate is unchanged.
- **Why:** Addition to the proposal: the product already estimates the wait, this removes its cause. Rules in ADR-0022.
- **State / next:** The contract change belongs in its own PR first. In the local demo data it suggests 35 instead of 30 minutes for academic advising and 20 instead of 15 for document requests; these are demo records, not measurements.
- **Refs:** UC-12, UC-15, SRS Eq. 4, ADR-0022

### 2026-12-22 · baris · web

- **Done:** The owner sees the waiting time first: estimated and measured wait as two bars on one scale with the mean difference below, on the only solid block of the screen. The other totals are rows beside it instead of eight equal cards. The team schedule marks the present time and colours appointments by service, with a legend; its seven-day view is a list grouped by day. The figures and the API are unchanged.
- **Refs:** UC-15, F10

### 2026-12-19 · zanyar · api

- **Done:** `AnalyticsFigures` gains two nullable fields, `meanEstimatedWaitMinutes` and `meanEstimationErrorMinutes` (additive; no field removed). Backend, web types and the owner screen follow.
- **State / next:** AGENT_RULES asks for contract changes in a separate PR first; this one went in the same PR as its implementation. Rule for the replay in ADR-0019.
- **Refs:** UC-15, SRS Eq. 4, milestone 6

### 2026-12-19 · zanyar · web

- **Done:** Owner analytics screen: period switch (last 7, 14 or 30 days), totals, a per-staff workload table with occupancy bars, and recent feedback. Owner demo account and navigation added.
- **State / next:** Runs on the prototype API (`web/src/api/analyticsApi.ts`) whose figures follow the same SRS 2.6 formulas; switch to `/api/v1` with the other screens. Charts use Mantine only (no chart library added).
- **Refs:** UC-15, F10

### 2026-12-19 · zanyar · backend

- **Done:** `getAnalytics`: booked, completed, cancelled and no-show counts, cancellation and no-show rates, measured mean wait, occupancy (Eq. 2) and mean rating, for the organization and per staff member. Owner only; 400 for a reversed period or one longer than 366 days.
- **Why:** Rules the SRS left open (which day an appointment belongs to, capacity in `T_avail`) are in ADR-0019.
- **State / next:** Verified with unit tests for every formula, slice tests and `AnalyticsIT` against the demo data (`./mvnw verify` green), and by hand against `docker compose up`.
- **Refs:** UC-15, SRS 2.6, Eq. 2, ADR-0019

### 2026-11-21 · selman · docs

- **Done:** Created the feature file; scope taken from the SRS.
- **Refs:** ADR-0001, ADR-0002
