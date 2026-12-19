# Notifications and reminders

## Scope

| | |
|---|---|
| SRS | F7 |
| Use cases | UC-17, UC-20 |
| Backend | `backend/src/main/java/com/smartappointment/notification/` |
| Web | — |
| Android | Push notifications |

## Status

In progress

## Open questions

- [ ] How many hours before the appointment is the reminder sent? (the SRS gives no number)
- [x] The e-mail is sent right after commit in the request's thread, so a slow SMTP server delays the response by up to `MAIL_TIMEOUT_MS`. Make it asynchronous (`@Async`) as the SDD says? It needs an executor and an await helper for tests. (Selman) → Yes, done 2026-12-19: the load test showed it also deadlocks the connection pool (see Log).

## Log

### 2026-12-19 · zanyar · backend

- **Done:** The invitation e-mail with the temporary password is sent after commit, asynchronously; it is not stored in `notification` (ADR-0020). Approved schedule changes reuse the cancellation notice.
- **State / next:** Seen in Mailpit against `make up`.
- **Refs:** ADR-0020

### 2026-12-19 · zanyar · backend

- **Done:** Appointment e-mails are now sent asynchronously (`@Async` on the after-commit listener, `common.config.AsyncConfig`, Spring Boot's virtual-thread executor) and outside any transaction.
- **Why:** In the 500-user load test (SRS P1, P2) every booking, reschedule and cancellation held its request's connection while the listener's `REQUIRES_NEW` borrowed a second one for the whole SMTP send. With enough writes at once the 10-connection pool deadlocked: requests waited for the 30 s pool time-out and 27–30 % failed. Hikari's leak detection traced every held connection to those three write paths.
- **State / next:** After the change the same test has 0 % errors. `NotificationIT` now waits up to 10 s for the record (P3 allows 30 s). `./mvnw verify` green (317 tests). The notice is lost if the backend stops between commit and send; a retry job is still an open point for reminders (F8).
- **Refs:** UC-20, SRS P1, P2, P3, `backend/load-tests/README.md`

### 2026-11-26 · yusuf · backend

- **Done:** B12 e-mail notices (UC-20). Booking, reschedule and cancel publish an `AppointmentEvent`; `AppointmentNotificationListener` handles it with `@TransactionalEventListener(AFTER_COMMIT)` in its own transaction, composes the confirmation, reschedule or cancellation e-mail, sends it through the `NotificationSender` interface (`SmtpNotificationSender`, Mailpit locally) and stores every attempt in `notification` (channel EMAIL, type, SENT with `sent_at` or FAILED, `provider_response` cut to the column's 1000 characters). An SMTP failure comes back as a FAILED result instead of an exception, and the appointment is already committed, so a failed send never undoes it. SMTP connect, read and write time-outs come from `MAIL_TIMEOUT_MS` (default 5000).
- **State / next:** 273 tests pass (`make backend-verify`). `NotificationIT` books with a failing sender (201, notification FAILED) and cancels with a working one (CONFIRMATION and CANCELLATION both SENT). Not yet checked against a running Mailpit (`make up`, then <http://localhost:8025>). Reminders (F7) and push are not part of the MVP.
- **Refs:** handoff B12, UC-20, AGENT_RULES sections 8 and 14

### 2026-11-22 · yusuf · backend

- **Done:** Added the `Notification` entity, the `NotificationChannel`, `NotificationType` and
  `NotificationStatus` enums, and `NotificationRepository`, mapped field-for-field to the V1
  schema.
- **Why:** B1 (entities and repositories) from the backend MVP handoff.
- **State / next:** No `NotificationSender` yet (B12). Verified with
  `NotificationRepositoryTest` (`@DataJpaTest`, Testcontainers) and `make backend-verify`.
- **Refs:** SRS Table 9, ADR-0001

### 2026-11-22 · selman · docs

- **Done:** Backend MVP work for this feature handed off to Yusuf as B12 (e-mail after commit, notification records), with rules and required tests.
- **Refs:** `docs/handoff/2026-11-22-backend-mvp.md`, ADR-0012

### 2026-11-21 · selman · backend

- **Done:** `notification` table in Flyway V1 with `provider_response` for the FCM / SMTP result and a partial index on pending notifications. Mailpit is wired as the local SMTP server.
- **Refs:** SRS 1.4.1.1, Table 9

### 2026-11-21 · selman · docs

- **Done:** Created the feature file; scope taken from the SRS.
- **Refs:** ADR-0001, ADR-0002
