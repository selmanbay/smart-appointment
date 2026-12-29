# Waiting time and staff recommendation

## Scope

| | |
|---|---|
| SRS | F9 |
| Use cases | UC-18, UC-19 |
| Backend | `backend/src/main/java/com/smartappointment/estimation/` |
| Web | `web/src/features/booking/` (recommendation cards) |
| Android | Book appointment |

## Status

In progress

## Open questions

- [ ] Accept ADR-0023: default α 0.05, 30 services before estimates, distribution chosen by the data (team).
- [x] For a service with no completed appointments, does learned_duration start at expected_duration? Yes, see ADR-0017.
- [ ] When no staff member has a free slot that day, should anyone be marked recommended? B7 recommends nobody. (Selman)
- [ ] `bookedSlots` counts the day's appointments except cancelled ones (completed and no-show included), and `meanRating` is rounded to one decimal. Does that match the staff card? (Selman)

## Log

### 2026-12-29 · yusuf · backend

- **Done:** The demo data follow rates of three public data sets: lognormal advising times with the spread of an outpatient clinic (standard deviation of the logarithm 0.44), lognormal document request times with the spread of a bank's call center (0.87) and 20 % no-shows. Only these rates are used; the minutes are scaled to our planned 30 and 15 minutes, and no rows of the data sets are in the repository. The seed now creates five named staff members, 120 customers, twelve weeks of history and seven days of bookings with at least four free slots per advisor and day. The simulation has one more row with the same rates (mean wait 37.5 to 9.7 min, overtime 49.3 to 14.8 min).
- **Why:** The final report uses these sources, and the learned distributions and the analytics need realistic durations.
- **State / next:** `./mvnw verify` passes (359 unit, slice and architecture tests, 49 integration tests), 19 pytest checks pass, and the web screens were checked with the new data. The seed was also run for every weekday. The shares of cancelled appointments (5 %) and taken slots (65 % past, about 57 % coming days) are assumptions. An existing local database keeps the old rows until `make db-reset`. Merge to `main` only after the report is submitted.
- **Refs:** ADR-0023, `backend/README.md` (demo data), `scripts/queueing/README.md`

### 2026-12-29 · yusuf · backend

- **Done:** The SimPy simulation uses 14 slots of 30 minutes and a 30-minute mean service time instead of 21 slots of 20 minutes; the opening time stays 420 minutes. With exponential times appointments reduce the mean wait from 41.5 to 23.6 min and the mean overtime from 59.7 to 37.1 min. The 17 pytest checks pass; M/M/1 difference 1.7 %.
- **Why:** The final report calculates with 30-minute appointments, and the repository has to give the same numbers.
- **State / next:** SRS 2.6 and the unit tests of Eq. 1 and Eq. 2 keep the 20-minute examples of the SRS.
- **Refs:** SRS 2.6, `scripts/queueing/README.md`

### 2026-12-28 · baris · backend, api

- **Done:** The estimated wait uses the distribution of the service times, the no-show share and services already in progress, instead of adding up means. Each service learns from its completed appointments (weight `max(1/n, α)`) and picks exponential, gamma or lognormal by its data from 30 services on. No estimate is shown before the training number is reached; staff are then ordered by how full the day is. The owner reads and changes α and the training number at `/organizations/{id}/waiting-estimate`.
- **Why:** Supervisor feedback of 2026-12-21 and 2026-12-28: explain λ and μ, adapt to measured services, let the owner decide.
- **State / next:** Unit tests compare the waits with 3,000,000 simulated days; no data from a real organization yet. Several customers at a time per staff member still uses Eq. 4 with means.
- **Refs:** ADR-0023, SRS Eq. 3 and Eq. 4, UC-18, UC-19

### 2026-12-19 · zanyar · backend

- **Done:** The SimPy simulation no longer defaults to a service-time variation chosen to match SRS Figure 9. It uses exponential times (the M/M/1 assumption) and prints the comparison for variations 1, 0.75, 0.5 and 0.25; appointments reduce waiting and overtime in every case (pytest checks this).
- **Why:** The team decided the simulation does not have to reproduce the SRS figures; tuning to them was circular.
- **Refs:** SRS 2.6, `scripts/queueing/README.md`

### 2026-12-19 · zanyar · backend

- **Done:** Estimate accuracy for milestone 6: analytics replays Eq. 4 over each past day as it was known at opening time and reports the mean estimated wait and its mean absolute error against the measured wait, in total and per staff member (owner screen: "Estimated wait", "Estimate error"). `scripts/queueing/` adds Eq. 5 (Erlang C, reproduces the SRS 22.4 ms and 26.7 ms) and the SimPy simulation of SRS Figure 9 with its M/M/1 check (1.7 % off), both under pytest.
- **Why:** SRS 2.6 promises to compare model results with measured data; the simulation code was not in the repository.
- **State / next:** The replay uses each service's current learned duration (earlier values are not stored, ADR-0019). The SRS does not state the simulation's service-time distribution; a coefficient of variation of 0.4 reproduces Figure 9 (exponential times give 21.8 min instead of 6.5). pytest is not in CI yet.
- **Refs:** SRS 2.6, Eq. 4, Eq. 5, ADR-0019, `scripts/queueing/README.md`

### 2026-11-26 · yusuf · backend

- **Done:** Eq. 3 is now applied on every completion (B10): `CatalogService.recordServiceDuration` locks the service row, computes the new learned duration from `service_end_at - service_start_at` with `LearnedDuration.next` and stores it in the same transaction as the COMPLETED status. The lock keeps two completions of the same service from overwriting each other.
- **Refs:** handoff B10, SRS Eq. 3, ADR-0017

### 2026-11-26 · yusuf · backend

- **Done:** B7 staff recommendation: `GET /api/v1/services/{serviceId}/staff-recommendations?date` (contract `listStaffRecommendations`). Every active staff member who provides the service is ranked by the estimated wait of their next free slot that day (Eq. 4, via the B6 slot computation); ties go to the higher mean rating, unrated staff after rated ones, staff without a free slot last, then staff id. The first option is recommended with `recommendationReason` "Shortest estimated wait", but only if it has a free slot. Each option carries the workload: `totalSlots` from Eq. 1 (`SlotsPerDay`, capacity included) and `bookedSlots` (the day's appointments, cancelled ones not counted). Computed on request, never stored. The ordering lives in `estimation.StaffRanking` (plain Java).
- **State / next:** 147 tests pass (`make backend-verify`, Docker up); `StaffRecommendationsIT` ranks Maya and Daniel against the demo data. Not yet tried in the web app.
- **Refs:** handoff B7, UC-18, UC-19, SRS Eq. 1, Eq. 4

### 2026-11-26 · yusuf · backend

- **Done:** Completed B5 as the handoff specifies: `estimation.SlotsPerDay` (Eq. 1) and `estimation.Utilisation` (Eq. 2), plain Java, with the SRS examples as unit tests (21 slots for 09-12 and 13-17 at 20 min; 17 × 20 min in 420 min ≈ 81 %), plus buffer, capacity 2 and empty-day cases. Two more Eq. 4 tests: `F_0` = now on the current day, and an on-time run with no wait.
- **State / next:** This corrects the 2026-11-22 entry, which left Eq. 1 and Eq. 2 for later. B6 (free slots) uses `SlotsPerDay`; B7 and analytics use `Utilisation`. Not wired into any bean or endpoint yet.
- **Refs:** B5, SRS Eq. 1–4

### 2026-11-22 · yusuf · backend

- **Done:** `estimation.LearnedDuration.next(...)` (Eq. 3) and `estimation.WaitingTimeEstimator.estimate(...)`
  (Eq. 4, including the capacity > 1 parallel-position case) implemented as plain Java, no Spring, no
  repositories; `ArchitectureTest.estimationIsPlainJava` and the rest of `make backend-verify` pass
  (88 tests: 81 unit/slice/architecture incl. 5 new estimation unit tests, plus 7 integration).
- **Why:** B5, next step after catalog reads (B4) towards free slots (B6) and staff recommendation (B7).
- **State / next:** Not wired into any Spring bean or controller yet; B6/B7/B10/B11 call these classes
  directly once they exist. No Eq. 1 (slots per day) or Eq. 2 (utilisation) code added here; those stay
  with the free-slots (B6) and recommendation/analytics work that actually needs them.
- **Refs:** B5, ADR-0017, SRS Eq. 3, Eq. 4

### 2026-11-22 · selman · docs

- **Done:** Backend MVP work for this feature handed off to Yusuf as B5 (Eq. 3, Eq. 4), B7 (staff recommendation), with rules and required tests.
- **Refs:** `docs/handoff/2026-11-22-backend-mvp.md`, ADR-0012

### 2026-11-22 · selman · web

- **Done:** Staff option card shows estimated wait, workload as "x of y slots booked", mean rating and a plain "Recommended: shortest estimated wait" line; the mock API ranks by wait, then rating.
- **State / next:** Values are sample data; the real numbers come from Eq. 3 and Eq. 4 in the backend.
- **Refs:** UC-18, UC-19

### 2026-11-21 · selman · docs

- **Done:** Created the feature file; scope taken from the SRS.
- **Refs:** ADR-0001, ADR-0002
