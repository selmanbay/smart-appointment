# Organization management

## Scope

| | |
|---|---|
| SRS | F2 (+ UC-13 branding) |
| Use cases | UC-13, UC-16 |
| Backend | `backend/src/main/java/com/smartappointment/organization/` |
| Web | `web/src/features/admin-organizations/` |
| Android | — |

## Status

In progress

## Open questions

- [x] Is UC-13 (logo, terminology) part of the MVP? No (ADR-0012).
- [ ] Does `getOrganization` need `ownerName` populated? The admin list and the create / update responses fill it in now; the public profile still returns `null`. Returns `null` for now; computing it needs
  owner data from `auth` and the admin-facing operations that would use it are out of MVP scope
  (ADR-0012).
- [ ] What should deactivating an organization do for customers? Today it only sets the flag: its services are still listed, and booking does not check it. (Yusuf)

## Log

### 2026-12-28 · baris · web, backend

- **Done:** Removed the accent colour from the "Add organization" form and the colour square from the list: the colour was saved but changed nothing in the app. The organization has a logo instead. The owner sets it under Settings > Organization and the admin can give it when adding an organization; it stands next to the name in the header, on the sign-in page and in the list. Without a logo only the name shows.
- **Done:** `logoUrl` takes an https address or a path on the web app, like `photoUrl` (one shared constraint, `PictureAddress`); an empty text removes the logo. Before, plain http addresses were accepted.
- **Verified:** `./mvnw verify` (359 unit and slice tests, 47 integration tests), `npm run lint`, `npm test` (84 tests).
- **Next:** name, address and terminology still have no screen.
- **Refs:** UC-13, UC-16

### 2026-12-28 · baris · backend, api

- **Done:** An organization stores the owner's two waiting estimate settings: weight of the last service and completed services before estimates are shown.
- **Refs:** ADR-0023

### 2026-12-22 · baris · web

- **Done:** Activating and deactivating an organization, staff member or service, and approving or rejecting new working hours, ask for a confirmation first. The question names what follows: how many booked appointments an approval cancels, and that a service cannot be brought back on this screen.
- **State / next:** Verified with the web tests and in the running app; the demo organization was really deactivated and activated again. Found on the way: an inactive organization still lists its services to customers, see the open question.
- **Refs:** UC-10, UC-11, UC-16

### 2026-12-19 · zanyar · backend

- **Done:** `GET /organizations` (admin, search by name or owner, paged), `POST /organizations` (admin; creates the owner account) and `PATCH /organizations/{id}` (owner edits the profile; only the admin changes the owner or `isActive`).
- **State / next:** Verified by `OrganizationSetupIT` and live. Invalid time zones give 400.
- **Refs:** ADR-0020, UC-13, UC-16

### 2026-11-22 · yusuf · backend

- **Done:** Contract operation getOrganization: `OrganizationController` and `OrganizationService`,
  mapped to `OrganizationResponse`. Added `existsById` so other features can check organization
  existence without touching the repository (used by `catalog`). Marked the route public (GET only)
  in `SecurityConfig`.
- **Why:** B4 of the backend MVP handoff.
- **State / next:** `ownerName` is always `null` for now (see open question). Verified with
  `OrganizationControllerTest`, `OrganizationServiceTest`, `make backend-verify`, and manually
  against the demo data: `GET /api/v1/organizations/1` returns Northbridge University's profile
  without a token; `GET /api/v1/organizations/999` answers 404.
- **Refs:** handoff B4, SRS F2

### 2026-11-22 · yusuf · backend

- **Done:** Added the `Organization` entity and `OrganizationRepository`, mapped field-for-field to
  the V1 schema; `terminology` uses Hibernate's native JSON mapping over the `jsonb` column.
- **Why:** B1 (entities and repositories) from the backend MVP handoff.
- **State / next:** No service or controller yet. Verified with `OrganizationRepositoryTest`
  (`@DataJpaTest`, Testcontainers) and `make backend-verify` (schema validates, ArchUnit passes).
- **Refs:** SRS Table 9, ADR-0001

### 2026-11-22 · selman · docs

- **Done:** Backend MVP work for this feature handed off to Yusuf as B1, B2, B4 (organization profile), with rules and required tests.
- **Refs:** `docs/handoff/2026-11-22-backend-mvp.md`, ADR-0012

### 2026-11-21 · selman · backend

- **Done:** `organization` table in Flyway V1; `terminology` stored as JSONB.
- **Refs:** SRS Table 9

### 2026-11-21 · selman · docs

- **Done:** Created the feature file; scope taken from the SRS.
- **Refs:** ADR-0001, ADR-0002
