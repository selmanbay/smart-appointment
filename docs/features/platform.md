# Platform and infrastructure

## Scope

| | |
|---|---|
| SRS | — |
| Use cases | — |
| Backend | `backend/src/main/java/com/smartappointment/common/` |
| Web | `web/src/app/`, `web/src/api/`, `web/src/components/` |
| Android | `web/capacitor.config.ts`, `web/android/` (demo shell, ADR-0021) |

## Status

In progress

## Open questions

- [ ] When are the backend and web Dockerfiles added to docker-compose?
- [x] Which coverage threshold do we start with once core features exist? 90 % of lines and 75 % of branches (backend, `jacoco:check` in `verify`), a few points below the measured 94 % and 79 %.
- [ ] Should the web client show times in the organization's time zone instead of the device's? (2026-12-20 log)

## Log

### 2026-12-28 · baris · backend

- **Done:** k6 load test repeated with the waiting estimate of ADR-0023 (500 users, 180 s hold, backend and database capped at 2 CPUs and 4 GB): reads p95 16 ms, bookings and reschedules p95 38 ms, 60 requests/s, 0 failures in 14,582 requests; capacity never exceeded in the race test.
- **State / next:** The old code was not measured again under the same conditions, so this is not a before-and-after comparison with 2026-12-19.
- **Refs:** SRS P1 and P2, ADR-0023, `backend/load-tests/README.md`

### 2026-12-23 · baris · web

- **Done:** Quieter look for all screens, replacing the one of 2026-12-22: white page and neutral grays, plum only for actions and choices, flat outlined surfaces, buttons without a lower edge, navigation and tabs as text with one gliding line. The sage page, the folder tabs, the plum blocks and the colours for waiting time are gone.
- **Why:** Review by the team: the concept is good, but the colours and raised shapes looked like a game site.
- **State / next:** Lint, format, type check and all web tests pass. Checked in the production build at 1360 and 390px for all four roles in light, and for the customer screens also at 360 and 820px and in dark. No horizontal page scroll.
- **Refs:** ADR-0013, `docs/design/UI_GUIDELINES.md`

### 2026-12-22 · baris · web

- **Done:** New look from the shared theme, in light and dark. Plum as the only accent on a sage page with one white sheet; green, yellow and orange are kept for waiting time. The navigation is a row of folder tabs that grow out of the sheet, and a plum bar on phones; the header shows the organization name instead of the product name. Content lies straight on the sheet as rows, with at most one `Spotlight` per screen, instead of stacked cards. `palette.ts` holds the ramps of both schemes. `ColorSchemeSwitch` slides from sun to moon while the new scheme opens as a circle from it; the browser remembers the choice and the page starts in it without a flash. Buttons, choices and free times react like keys (feedback defined once in `theme.module.css`), 44px high on touch screens, reduced motion respected. Repeated subtitles and labels are gone.
- **Why:** Feedback from the MVP demo: the interface looked generic. The charcoal theme of 2026-12-20 is replaced.
- **State / next:** `Columns` is removed, nothing used it any more. Lint, format, type check and the web tests pass. Checked in a production build at 1360px and 390px for all four roles in light and dark: no horizontal page scroll, text contrast at least 4.5:1. The switch was measured over four presses in a row: the thumb moves without a jump in both directions. Not tried on a real phone; the APK has to be rebuilt to get the new look.
- **Refs:** ADR-0013, `docs/design/UI_GUIDELINES.md`

### 2026-12-21 · baris · backend

- **Done:** The demo organization in `R__demo_data.sql` uses `Asia/Nicosia` instead of `Europe/Istanbul`. The demo runs in Northern Cyprus (UTC+2 in winter) and the web client formats times in the device's zone, so with Istanbul every appointment showed one hour early on local devices: the agenda listed 08:30 under working hours 09:00-16:00, and e-mails gave a time one hour later than the app. Checked after `docker compose down -v` and `up -d --build`: the organization reads `Asia/Nicosia`, slots and staff recommendations come back as `09:00+02:00`, and a browser in UTC+2 shows Maya's 22 December booking at 09:30 under 09:00-16:00. `FreeSlotsIT` reads the seed and expected a fixed `+03:00`; it now takes the zone and offset from the demo organization's zone, so it also holds across daylight saving time. The other tests that read the seed use the zone only to pick the next weekday.
- **State / next:** The seed skips an existing organization, so the change applies only to a fresh database (`make db-reset` or `docker compose down -v`). The open question on showing times in the organization's zone stays open; until then demo devices must share the organization's zone. The seed puts history on the 14 days before it runs and bookings from the next day on, so a reset on the demo day leaves that day's agenda empty.
- **Refs:** open question above, 2026-12-20 android entry

### 2026-12-21 · baris · infra

- **Done:** nginx in the web container also forwards Swagger UI and the descriptions it loads (`/swagger-ui`, `/v3/api-docs`, `/openapi.yaml`), so Swagger opens on the app's origin and its generated server URL is the public one. `CI / queueing` runs pytest for `scripts/queueing/` and is part of `ci-ok` (17 tests pass in `python:3.13-slim`). Folder ownership in CONTRIBUTING section 1 and `.github/CODEOWNERS` follows the git history; the README status and the SDD work history cover the work up to the demo. Checked through a quick tunnel after merging #15: sign-in with the named and the simple demo accounts 200, Swagger UI 200 with the tunnel URL as its server.
- **State / next:** The contract view in Swagger names `http://localhost:8080/api/v1` as its server, so "Try it out" from another machine works only in the generated view. Not changed here: branch protection (repository settings), the web bundle size warning, the open Dependabot PRs.
- **Refs:** ADR-0014, ADR-0015, `scripts/queueing/README.md`

### 2026-12-20 · baris · infra

- **Done:** The web container's nginx now proxies `/api/` to the backend and passes `X-Forwarded-Host` and `X-Forwarded-Proto`; compose builds the web image with `VITE_API_URL=/api/v1`. The app and the API share one origin, as ADR-0015 and SDD section 3.3 describe. The backend already uses `server.forward-headers-strategy: framework`, so its CORS check sees a same-origin request and no extra origin is needed. Checked on `http://localhost:5173`: sign-in 200, `/me` 200, a POST with the XSRF token 204, without it 403, from a foreign origin 403. Same results through a Cloudflare quick tunnel (cloudflared 2026.12.2), and in a browser on the tunnel URL Alex signed in and booked a document request with Daniel; Mailpit received the confirmation.
- **State / next:** Lets the MVP demo be opened from a phone through one tunnel link. A quick tunnel link is public and the sign-in page shows the demo account buttons, so close the tunnel after the demo. The Vite dev server (`npm run dev`) still has no `/api` proxy and calls `localhost:8080` with CORS; the APK is unchanged. Not tested: recreating only the backend container while nginx keeps running.
- **Refs:** ADR-0005, ADR-0015, SDD 3.3

### 2026-12-20 · baris · android

- **Done:** Demo APK that wraps the web client in Capacitor 9.2.0 (ADR-0021, Proposed): `web/capacitor.config.ts`, the generated native project `web/android/` (compileSdk 37, minSdk 26) and pinned `@capacitor/core`, `@capacitor/android` and `@capacitor/cli`. `web/android/` is excluded from ESLint, Prettier and the web Docker context; `.env.example` allows the `http://localhost` origin. On a `Medium_Phone_API_36.1` emulator with `adb reverse tcp:8080 tcp:8080` and `docker compose up`, Alex signed in with the cookie, booked academic advising with Maya (POST with the XSRF token), saw it under My appointments, and Mailpit received the confirmation e-mail. `npm run lint`, `format:check`, `typecheck`, `test` (27 tests) and `build` pass.
- **State / next:** The web client formats times in the device time zone, not the organization's: on an emulator in GMT, Europe/Istanbul 09:00 shows as 06:00, so the demo device must use Europe/Istanbul. Installing Capacitor also moved two dev-only transitive packages in the lockfile (`minimatch` 11.0.9 → 11.0.19, `@isaacs/nonrecursive-glob-match` 1.1.0 → 1.1.9). Not tested: a physical device, a release build.
- **Refs:** ADR-0005, ADR-0015, ADR-0021, `android/README.md`

### 2026-12-20 · yusuf · backend

- **Done:** Coverage minimum: `jacoco:check` in `verify` fails the build below 90 % lines or 75 % branches (`coverage.*.minimum` in `backend/pom.xml`). Measured before: 94.3 % lines and 79.4 % branches with Docker, 93.9 % and 79.4 % without, so machines without Docker are not blocked. `CI / backend-test` writes the line and branch coverage to the run summary.
- **Done:** Swagger UI's "Implemented (generated from code)" view has a title, the contract version and the contract's `bearerAuth` scheme (`common.config.OpenApiConfig`), so its Authorize button takes the `accessToken` from `POST /api/v1/auth/login`. `BackendApplicationIT` checks it.
- **Refs:** ADR-0007, ADR-0010, ADR-0014, ADR-0015

### 2026-12-19 · zanyar · backend

- **Done:** k6 load tests for SRS P1 and P2 in `backend/load-tests/`: 500 concurrent customers (think time from Little's law) and a same-slot booking race, on a stack capped at 2 CPUs and 4 GB.
- **State / next:** Warm run: reads p95 69 ms, writes p95 135 ms, 61 requests/s, 0 % errors, capacity never exceeded; Eq. 5 predicts the measured means within their order. The first run found a connection-pool deadlock in the e-mail listener (fixed, see notification log). A cold JVM still misses P1 in its first minutes. Not in CI (manual, before releases, ADR-0008).
- **Refs:** SRS P1, P2, Eq. 5, `backend/load-tests/README.md`

### 2026-12-19 · zanyar · infra

- **Done:** Ran the full stack (`docker compose up --build`: db, mailpit, backend, web) on an Intel Mac with macOS 15 using Colima instead of Docker Desktop. All four services start, `/actuator/health` returns `UP`, protected routes return 401 without a session, and the web prototype at `http://localhost:5173` signs in with a demo account and shows the booking screen.
- **State / next:** Opened `develop/zanyar`. The web app still runs on mock data; next is picking a feature to own.

### 2026-11-26 · yusuf · backend

- **Done:** `common.web.PageMetadata` is the shared paging block of list responses (contract `PageInfo`: page, size, totalElements, totalPages). Named `PageMetadata` because the naming rule bans an `Info` suffix; the JSON shape matches the contract.
- **Refs:** handoff B11, AGENT_RULES section 12

### 2026-11-26 · yusuf · backend

- **Done:** 409 problems from `BusinessRuleException` can now carry a `code` and a `title` (contract `BookingProblem`); `GlobalExceptionHandler` adds them to the RFC 7807 body. Older callers without a code are unchanged.
- **Refs:** handoff B8, contract `BookingProblem`

### 2026-11-26 · yusuf · backend

- **Done:** Removed `hibernate.jdbc.time_zone: UTC` from `application.yml`. It made Hibernate convert `TIME` columns between UTC and the JVM's default zone: on a JVM at +02:00, saving working hours 09:00 stored 07:00, and the seeded 09:00 was read as 11:00. Instants were not affected; they are `timestamptz` and Hibernate binds them as UTC without the setting. `ScheduleRepositoryTest` and `AppointmentRepositoryTest` now check the stored values with SQL after clearing the persistence context, so the bug cannot hide behind Hibernate's cache again.
- **Why:** Found by `FreeSlotsIT` (B6): slots came back two hours late. Docker images run the JVM in UTC, so `make up` did not show it.
- **Refs:** handoff B1, B6

### 2026-11-22 · yusuf · backend

- **Done:** Verified B2 (demo data) and B3 (JWT sign-in) on a machine with Docker, on `feature/verify-b2-b3` branched from `develop/selman`. `make lint` passed. `make backend-verify` passed: 58 unit/slice/ArchUnit tests + 7 integration tests (`AuthFlowIT`, `BackendApplicationIT`, `DemoDataIT`, all `*RepositoryTest`), 0 failures, 0 skipped. `make up` started the stack; Swagger UI loaded at `/swagger-ui/index.html`; `POST /api/v1/auth/login` for `alex.morgan@example.com` returned 200 with a `sa_access` cookie; `GET /api/v1/me` with that cookie returned Alex Morgan; the database held 1 organization, 9 users, 117 appointments.
- **Why:** Selman had no Docker on his machine, so `DemoDataIT`, `AuthFlowIT`, `BackendApplicationIT` and the Docker stack were previously only checked in CI, not locally.
- **State / next:** Nothing needed fixing; both B2 and B3 are confirmed working end to end. Merged (fast-forward) into `develop/yusuf`.
- **Refs:** handoff `docs/handoff/2026-11-22-backend-mvp.md`, ADR-0012, ADR-0015

### 2026-11-22 · selman · docs

- **Done:** SDD sources in `docs/sdd/`: `WORK_HISTORY.md` (every work item with person, date, description, traceability and commit, from git and the feature logs; hours left for the team) and `DESIGN_FLOWS.md` (class diagram, three activity diagrams, sequence diagrams for UC-3, UC-4, UC-8 and UC-2, DFD level 0, component and deployment diagram, each with rationale). All ten Mermaid diagrams render with Mermaid 11.
- **State / next:** Booking-side classes are marked «planned»; update the diagrams when B4–B12 land.

### 2026-11-22 · selman · backend

- **Done:** Shared security pieces for B3: `JwtProperties`, `JwtConfig` (encoder, decoder with issuer check, role-to-authority mapping, password encoder), `AccessCookieAuthenticationFilter`, `CsrfCookieFilter`, `CorsConfig` (credentials allowed for listed origins), `ProblemResponses` (RFC 7807 for 401, 403 and 429; the rate-limit filter now uses it), an injectable `Clock`. Tests always run with `application-test.yml`.
- **Why:** Checkstyle's fan-out limit rejected the first versions of `AuthController`, `AuthService` and `SecurityConfig`; they were split (`AccountController`, `AccountService`, `CorsConfig`) instead of relaxing the rule.
- **Refs:** ADR-0007, ADR-0015

### 2026-11-22 · selman · backend

- **Done:** B2 demo data as a repeatable Flyway migration `db/seed/R__demo_data.sql`, loaded only by the `local` profile: one organization, owner, admin, two staff, five customers, two services with rules, Mon–Fri working hours, two weeks of completed appointments with recorded service times, no-shows, cancellations and ratings, and the next working week of bookings. Tests now always run with the `test` profile (surefire and failsafe) so the demo data never reaches them; `DemoDataIT` loads it on purpose. Added `make db-reset`.
- **Why:** A repeatable migration with a guard avoids clashing with the next schema version (`V2`), which the handoff's `V2__demo_data.sql` would have done.
- **State / next:** SQL and PL/pgSQL syntax checked with the PostgreSQL parser (libpg_query); `./mvnw verify` passes locally but `DemoDataIT` was skipped (no Docker). It runs in CI on the PR. Demo password is fake and documented in `backend/README.md`.
- **Refs:** handoff B2, ADR-0012

### 2026-11-22 · selman · api

- **Done:** Wrote the full contract in `api/openapi.yaml`: 35 operations covering UC-1 to UC-20 (auth, organizations, services and rules, staff, working hours and change requests, recommendations, slots, appointments with book / reschedule / cancel / status, agenda, feedback, analytics), RFC 7807 errors with booking error codes, pagination, idempotency key for booking, and `x-srs`, `x-mvp`, `x-rate-limit-group` on every operation. Added Redocly lint (`make api-lint`, CI) and Swagger UI in the backend serving the contract next to the generated description (ADR-0014). The backend image now builds from the repository root.
- **State / next:** Contract lint passes; `./mvnw verify` passes (27 tests). Swagger UI in the running backend and the new Docker build were not run locally (no Docker); `BackendApplicationIT` checks Swagger in CI. Web types are still hand-written for the prototype; generate them from the contract next.
- **Refs:** ADR-0014, CONTRIBUTING section 6

### 2026-11-22 · selman · web

- **Done:** Web skeleton: Vite 8, React 19, TypeScript 6, Mantine 9 as the only UI library with one theme (ADR-0013), shared layout components (AppFrame, Page, Section, Panel, Columns) with fixed spacing (UI_GUIDELINES section 5), React Router, TanStack Query, Vitest. ESLint boundaries rule migrated to the plugin's v7 syntax and verified to block cross-feature imports. Web Dockerfile (nginx) and compose service added.
- **Why:** MVP screens must look consistent when four people and their agents add to them; the prototype's generic AI styling was replaced (UI_GUIDELINES section 1).
- **State / next:** Lint, type check, 7 Vitest tests and the production build pass locally. Checked in the browser at 1440px and 375px. The Docker image was not built locally (no Docker); CI builds it. Screens use mock data until the API exists.
- **Refs:** ADR-0012, ADR-0013, docs/design/UI_GUIDELINES.md

### 2026-11-21 · selman · docs

- **Done:** Cleaned up the repository root: full agent rules moved to `docs/guides/AGENT_RULES.md`, team rules to `docs/guides/CONTRIBUTING.md`, the logging guide to `docs/guides/LOGGING.md`. The root keeps only `README.md` and a short `AGENTS.md` entry point; Claude Code's entry point is `.claude/CLAUDE.md`. All references and links were updated.
- **State / next:** Not verified that Claude Code picks up `.claude/CLAUDE.md` in a fresh session; Codex and Cursor read the root `AGENTS.md`.

### 2026-11-21 · selman · infra

- **Done:** Rebuilt CI as a standard pipeline: repo lint (English, actionlint, hadolint, markdownlint), separate backend lint / test / image jobs with uploaded reports, web and Android jobs ready for when those apps exist, one aggregated `ci-ok` check. Added a Security workflow (dependency review, CodeQL) and a `Makefile` that mirrors CI locally. Fixed the earlier CI failure (`hashFiles()` is not allowed in job conditions).
- **State / next:** `make lint` and `make test` pass locally (26 tests, markdownlint 0 issues). actionlint, hadolint, the Docker build and CodeQL run only in CI and have not run yet; check the first run after pushing. Import the updated ruleset (required checks changed).
- **Refs:** ADR-0010

### 2026-11-21 · selman · docs

- **Done:** Added `docs/PROJECT_MAP.md`: structure map with build markers, feature map, task routing table, test layers and commands per app, quality gates, local services. docs/guides/AGENT_RULES.md, CLAUDE.md, README and the PR template now send everyone there first.
- **State / next:** Keep the map current in the same PR as structural changes (PROJECT_MAP section 9).

### 2026-11-21 · selman · backend

- **Done:** Backend skeleton: Spring Boot 4.2.0 on Java 21, profiles (`local`, `prod`), typed config records, stateless security with CORS, pluggable rate limiting (Bucket4j, off locally), RFC 7807 errors, correlation id, Dockerfile and compose service. Spotless, Checkstyle 14.4.0, ArchUnit (8 rules) and JaCoCo wired into `./mvnw verify`. Load tests moved to `backend/load-tests/`; Android test folders added (ADR-0009).
- **Why:** Every feature builds on the same infrastructure; hosting later is configuration only (ADR-0008).
- **State / next:** `./mvnw verify` passes with 26 tests on JDK 21. `BackendApplicationIT` (Flyway against real PostgreSQL) and the Docker image were not run because Docker is not installed on this machine. Until JWT exists every API route except `/api/v1/auth/**` and health returns 401.
- **Refs:** ADR-0007, ADR-0008, ADR-0009

### 2026-11-21 · selman · infra

- **Done:** Added quality gates: web ESLint + Prettier config, backend Checkstyle config, `english-only` CI check. Defined hosting-ready patterns (profiles, typed config, pluggable rate limiting, layered tests).
- **Why:** Prevent spaghetti code from agent-written changes; keep the local MVP deployable later by configuration only.
- **State / next:** ESLint and Checkstyle configs verified on sample files in a temp project, not yet in the real `web/` and `backend/` (no code there). Wire Spotless, Checkstyle and ArchUnit into `pom.xml` and the ESLint dev dependencies into `package.json` when the skeletons are generated.
- **Refs:** ADR-0007, ADR-0008

### 2026-11-21 · selman · docs

- **Done:** Created the feature file; scope taken from the SRS.
- **Refs:** ADR-0001, ADR-0002
