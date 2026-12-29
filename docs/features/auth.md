# Authentication and roles

## Scope

| | |
|---|---|
| SRS | F1 |
| Use cases | UC-1, UC-2 |
| Backend | `backend/src/main/java/com/smartappointment/auth/` |
| Web | `web/src/features/auth/` |
| Android | Sign in / sign up |

## Status

In progress

## Open questions

- [x] Token lifetime: is a refresh token needed? No for the MVP: 8-hour access token, configurable with `JWT_LIFETIME` (ADR-0015).
- [x] Are Staff and Owner accounts created by sign-up or by invitation? By invitation: the owner or admin creates them and a temporary password is e-mailed (ADR-0020, Proposed).
- [ ] Invited users keep the temporary password: add a change-password endpoint to the contract? (Selman)

## Log

### 2026-12-28 · baris · web

- **Done:** The floor plan is gone from the signed-out pages. They now say in words what the product is for, with the organization, its address and the services that can be booked. The appointments page shows the address as text.
- **Verified:** `npm run lint`, `npm test` (79 tests).
- **Refs:** UC-2, `docs/design/UI_GUIDELINES.md`

### 2026-12-23 · baris · web

- **Done:** The floor plan next to the sign-in form is a plain architectural drawing: thin gray lines without shadows, and only room 106 and the way to it in the accent, ending in a small mark instead of a map pin.
- **Refs:** UC-2, `docs/design/UI_GUIDELINES.md`

### 2026-12-22 · baris · web

- **Done:** Sign-in and register share `AuthFrame`: a drawn floor plan of the demo building with the way from the bus stop to the office, and on it the organization name, the address and the bookable services with their length (both public endpoints). The slogan and the feature list are gone, "Sign in" stays disabled until both fields are filled, and the eight demo buttons became four, one per role. On phones the plan shows the whole way from the pavement to the room.
- **State / next:** The plan draws room 106 at 18 College Road, a fictional place. The seed (`R__demo_data.sql`) still says "Student Centre, Floor 2"; the address was changed only in the local database through the owner API, so the seed needs the same line. The simple demo accounts (`customer@`, `staff@`, `owner@`, `admin2@example.com`) still sign in when typed; they no longer have a button.
- **Refs:** UC-1, UC-2, `docs/design/UI_GUIDELINES.md`

### 2026-12-20 · yusuf · web

- **Done:** `SignInPage.test.tsx` (Vitest): a simple demo button signs in with password `123456` and lands on its role's home, a named demo button uses `demo-password-2026`, a typed e-mail is sent without surrounding spaces, and a failed sign-in shows the error and stays on the page.
- **Refs:** UC-2

### 2026-12-20 · yusuf · web

- **Done:** The sign-in page has a second demo group, "Simple demo logins · password 123456", with one button per role for `customer@`, `staff@`, `owner@` and `admin2@example.com`; each demo entry now carries its own password.
- **State / next:** Web lint, format check, type check, 27 tests and build pass. Checked against `make up`: the owner button signs in to Analytics and Sign out returns to the sign-in page.
- **Refs:** UC-2

### 2026-12-20 · yusuf · backend

- **Done:** Simple demo logins in `db/seed/R__demo_data.sql`, one per role, all with the fake password `123456`: `customer@example.com`, `staff@example.com` (Document request only, Mon–Fri 09:00–16:00), `owner@example.com` (second owner of the demo organization), `admin2@example.com`. A separate block that skips existing accounts, so a running local database gets them without `make db-reset`. The named demo accounts are unchanged.
- **State / next:** `SimpleDemoLoginsIT` signs in with each one through `/auth/login`; `DemoDataIT` counts updated. The web sign-in page's demo buttons still show the named accounts.
- **Refs:** handoff B2, UC-2

### 2026-12-19 · zanyar · backend

- **Done:** `POST /auth/register` creates a customer and signs them in (201, cookie); `PUT /me/device-token` stores the FCM token. Owner and staff accounts are created by invitation with a mailed temporary password (ADR-0020).
- **State / next:** Verified by unit tests, `OrganizationSetupIT` (owner signs in with the mailed password) and live against `make up` + Mailpit. No change-password endpoint yet.
- **Refs:** ADR-0020, UC-1, UC-16

### 2026-11-26 · yusuf · backend

- **Done:** Fixed: an `sa_access` cookie whose token no longer verifies (expired, or signed with an earlier `JWT_SECRET`) made login, logout and public endpoints answer 401, and the browser cannot remove the HttpOnly cookie itself. The cookie filter now ignores such a cookie, so the request continues unauthenticated (login works, `/me` still answers 401). Bearer headers are unchanged: a bad bearer token is still a 401.
- **Refs:** ADR-0015, `AccessCookieAuthenticationFilterTest`, `AuthControllerTest.loginIgnoresAStaleAccessCookie`

### 2026-11-22 · selman · backend

- **Done:** B3 sign-in (ADR-0015, Proposed): `POST /api/v1/auth/login`, `POST /api/v1/auth/logout`, `GET /api/v1/me`. Stateless HS256 JWT (Spring Security resource server, no extra library) with `sub`, `role`, `organizationId`, `staffId`; secret from `JWT_SECRET` (startup fails under 32 bytes). Browsers get an HttpOnly `SameSite=Strict` cookie on `/api`; Android uses the bearer token from the response body. CSRF stays on for cookie requests (SPA `XSRF-TOKEN` cookie + `X-XSRF-TOKEN` header); bearer requests and login are exempt. Passwords via the delegating encoder (`{bcrypt}`); unknown e-mail and wrong password give the same 401 problem and take the same time. Contract updated (logout, `cookieAuth`, CSRF header).
- **Why:** F1 / UC-2 for the MVP; tokens out of JavaScript's reach (XSS) without giving up CSRF protection.
- **State / next:** 58 unit and slice tests pass locally; `AuthFlowIT` (login → `/me` with cookie → logout with CSRF) runs only in CI. A test caught that resolving the cookie in Spring's bearer resolver silently disabled CSRF for cookie requests; the cookie is now turned into a bearer header by a filter that runs after the CSRF check. The web app still uses the in-memory demo session; switching it to `/auth/login` and `/me` is the next web task.
- **Refs:** ADR-0015, handoff B3, contract `login`, `logout`, `getCurrentAccount`

### 2026-11-22 · yusuf · backend

- **Done:** Added the `AppUser` entity, `UserRole` enum and `AppUserRepository` (with
  `findByEmail`), mapped field-for-field to the V1 schema.
- **Why:** B1 (entities and repositories) from the backend MVP handoff.
- **State / next:** Sign-in and the JWT filter (B3) are not started; the
  `ck_app_user_org_required` constraint is enforced by the database, not yet by a service.
  Verified with `AppUserRepositoryTest` (`@DataJpaTest`, Testcontainers) and `make backend-verify`.
- **Refs:** SRS Table 9, ADR-0001

### 2026-11-22 · selman · docs

- **Done:** Backend MVP work for this feature handed off to Yusuf as B3 (JWT sign-in) and the auth part of B1/B2, with rules and required tests.
- **Refs:** `docs/handoff/2026-11-22-backend-mvp.md`, ADR-0012

### 2026-11-22 · selman · web

- **Done:** Prototype sign-in with two demo accounts (customer, staff) held in memory, and a role guard on routes.
- **State / next:** Replace with e-mail and password against the JWT endpoint once it exists.

### 2026-11-21 · selman · backend

- **Done:** `app_user` table in Flyway V1 (unique e-mail, role check, org required for owner and staff). Security is stateless and returns 401 for everything except `/api/v1/auth/**` and health; JWT is not implemented yet.
- **State / next:** Implement sign-up, sign-in and the JWT filter in `auth/`.
- **Refs:** SRS Table 9, ADR-0008

### 2026-11-21 · selman · docs

- **Done:** Created the feature file; scope taken from the SRS.
- **Refs:** ADR-0001, ADR-0002
