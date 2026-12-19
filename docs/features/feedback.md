# Feedback

## Scope

| | |
|---|---|
| SRS | F11 |
| Use cases | UC-7 |
| Backend | `backend/src/main/java/com/smartappointment/feedback/` |
| Web | `web/src/features/my-appointments/` |
| Android | My appointments |

## Status

Testing

## Open questions

- None

## Log

### 2026-12-19 · zanyar · web

- **Done:** Customers rate a completed appointment from My appointments (1–5 stars, optional comment, once); the owner sees the latest ratings on the analytics screen.
- **State / next:** Still on the prototype API (`web/src/api/feedbackApi.ts`, mock data) with the contract's signatures; switch to `/api/v1` together with the other screens. Vitest covers the form and the card.
- **Refs:** UC-7, UC-15

### 2026-12-19 · zanyar · backend

- **Done:** `submitFeedback` and `listFeedback` from the contract. Only the customer who booked a completed appointment can rate it, once (409 `NOT_COMPLETED` / `ALREADY_GIVEN`, also under a concurrent second rating); only the organization's owner lists ratings, newest first, optionally per staff member.
- **State / next:** Verified with unit, slice and `FeedbackIT` tests (`./mvnw verify` green) and by hand against `docker compose up`. Appointments are read by entity name, so `feedback` still does not depend on `booking`.
- **Refs:** UC-7, UC-15, SRS 2.5

### 2026-11-26 · yusuf · backend

- **Done:** `FeedbackService.findMeanRatingByStaffId(...)`: the mean rating of each staff member's appointments, for the B7 tie-break. Staff without any rating are left out.
- **Refs:** handoff B7, UC-18

### 2026-11-22 · yusuf · backend

- **Done:** Added the `Feedback` entity and `FeedbackRepository` (with `findByAppointmentId`),
  mapped field-for-field to the V1 schema.
- **Why:** B1 (entities and repositories) from the backend MVP handoff.
- **State / next:** No feedback endpoint yet. Verified with `FeedbackRepositoryTest`
  (`@DataJpaTest`, Testcontainers) and `make backend-verify`.
- **Refs:** SRS Table 9, ADR-0001

### 2026-11-21 · selman · backend

- **Done:** `feedback` table in Flyway V1: one per appointment, rating 1-5.
- **Refs:** SRS Table 9

### 2026-11-21 · selman · docs

- **Done:** Created the feature file; scope taken from the SRS.
- **Refs:** ADR-0001, ADR-0002
