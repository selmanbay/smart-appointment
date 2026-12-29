# Project status

The current state of the project. Read [`PROJECT_MAP.md`](PROJECT_MAP.md) first for the structure and commands. Update rules: [`guides/LOGGING.md`](guides/LOGGING.md) section 3.

Last updated: 2026-12-28

## Summary

Team rules, folder structure and the backend skeleton are ready. Entities and repositories for
all eleven SRS tables are in place (B1). Demo seed data (B2) and JWT sign-in (B3) are done and
verified locally with Docker. Catalog reads (B4: organization profile, active services,
appointment rule, working hours) are done. Waiting-time estimation (B5: slots per day Eq. 1, utilisation
Eq. 2, learned duration Eq. 3, estimated wait Eq. 4) is done, plain Java with no Spring dependency.
Free slots (B6), staff recommendation (B7), booking under a capacity lock (B8), reschedule /
cancel (B9), status changes with learned duration (B10), the agenda / my appointments reads (B11)
and e-mail notices after commit (B12) are done: every backend MVP task of the handoff is
implemented. Feedback (F11: rate, list) and analytics (F10: workload figures) endpoints followed. k6 load
tests pass SRS P1 and P2 with 500 users after a pool-deadlock fix in the e-mail listener.
Every operation in the contract now has a backend implementation: register, device token,
organization admin, service / staff / rule / working-hours management, schedule change requests
and the team schedule (ADR-0020). `make backend-verify` passes (406 tests: 359 unit, slice,
repository and architecture plus 47 integration) and the app starts against
PostgreSQL with `ddl-auto: validate`. Goal: an MVP that runs locally (backend + React + PostgreSQL
via `docker compose up`), see ADR-0005.

## Features

| Feature | SRS | Status | Note |
|---|---|---|---|
| [Platform and infrastructure](features/platform.md) | — | In progress | Repo rules, CI pipeline, lint, backend skeleton, responsive web shell with mobile bottom navigation done; nginx serves the API and Swagger on the app's origin; Android demo APK (Capacitor, ADR-0021); queueing pytest in CI |
| [Authentication and roles](features/auth.md) | F1 | Testing | Sign-in, sign-out, `/me`, register and device token done; web wired to real JWT cookie auth, registration and profile screens |
| [Organization management](features/organization.md) | F2 (+ UC-13 branding) | Testing | getOrganization, admin list / create / update done (ADR-0020); admin web screen wired to API |
| [Services and staff](features/catalog.md) | F3 | Testing | Service and staff reads and owner management done; owner settings web tabs wired to API |
| [Working hours, capacity and rules](features/schedule.md) | F4 | Testing | Rule and working-hours reads and writes done; staff hours editor and owner approval queue wired to API |
| [Booking: slots, booking, cancel, reschedule, status](features/booking.md) | F5, F6, F8 | Testing | Backend B6–B11 done; web booking, cancel confirmation, inline reschedule, staff agenda and team schedule wired to API |
| [Waiting time and staff recommendation](features/estimation.md) | F9 | Testing | Eq. 1–4 calculations (B5) and staff recommendation (B7) done; estimate from the service time distribution with owner settings (ADR-0023, proposed); web booking and reschedule wired to recommendations API |
| [Notifications and reminders](features/notification.md) | F7 | In progress | E-mail confirmation, reschedule and cancellation notices done (B12); reminders and push after the MVP |
| [Workload and analytics](features/analytics.md) | F10 | Testing | `getAnalytics` done; owner analytics screen wired to API; duration suggestion per service (ADR-0022, proposed) |
| [Feedback](features/feedback.md) | F11 | Testing | Submit and list endpoints done; rating form and owner feedback list wired to API |

## Next

MVP scope: ADR-0012 (UC-3 book, UC-4 reschedule / UC-5 cancel, UC-8 service status, web screens for Figures 2–4).

| Who | Work | Where |
|---|---|---|
| Yusuf | Backend MVP tasks in order. B1 (entities, repositories), B2 (demo data), B3 (JWT sign-in), B4 (catalog reads), B5 (estimation), B6 (free slots), B7 (recommendation), B8 (booking), B9 (reschedule / cancel), B10 (status), B11 (agenda, my appointments) and B12 (e-mail) are done; next: try the stack with `make up` and support the web switch from mock data | [`handoff/2026-11-22-backend-mvp.md`](handoff/2026-11-22-backend-mvp.md) |
| Selman | Web: generate API types from the contract, switch screens to the API as endpoints land, cancel confirmation and reschedule flow | `web/` |
| Selman | SDD: diagram sources and work history drafted in `docs/sdd/`; fill in hours and export the diagrams | `docs/sdd/` |
| Team | Work split recorded in CONTRIBUTING section 1 and CODEOWNERS (2026-12-21); Android demo shell done (ADR-0021), native Android app after the MVP | |

## Blockers

- SDD report due on 2026-11-26; coding speeds up after that.

## Deadlines

| Date | Deliverable |
|---|---|
| 2026-11-26 | SDD report |
