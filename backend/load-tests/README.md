# k6 load tests

Checks the performance requirements of SRS 2.4 against the local stack:

- **P1:** read requests < 500 ms; 95 % of booking and reschedule requests < 1 s, with 500
  concurrent users on a server with 2 vCPUs and 4 GB RAM.
- **P2:** at least 50 requests/s with 500 concurrent users, error rate < 1 %, and staff capacity
  never exceeded, even when many customers book the same slot at once.

| File | Purpose |
|---|---|
| `p1-p2-load.js` | 500 customers browse and book (P1 response times, P2 throughput and error rate) |
| `capacity-race.js` | 100 customers book the same slot at the same instant, 5 rounds (P2 capacity) |
| `lib.js` | Configuration, sign-in, slot lookup and clean-up shared by both scripts |
| `compose.load.yaml` | Caps the backend and PostgreSQL at 2 CPUs and 4 GB together |
| `seed-load-users.sql` | 500 fictional customers, one per virtual user |
| `check-capacity.sql` | Lists any moment where a staff member has more appointments than capacity |

## How the load is shaped

Each virtual user is one signed-in customer who sends one request, then thinks for 7–11 s
(mean 9 s). By Little's law (SRS 2.6) the request rate is `X = N / (R + Z)`, so 500 users give
about `500 / 9 s ≈ 55` requests/s, above the 50 that P2 asks for. 95 % of the requests are reads
(services, staff recommendations, free slots, my appointments, one at a time); 5 % start a
booking, which the same user later reschedules once and cancels. A refused slot (409) or a broken
rule (422) is a correct answer under load, so the P2 error rate counts only time-outs, 400 and 5xx.

The run ramps up to 500 users in 60 s, holds them for 180 s and ramps down. P1 and P2 are judged
on the 180 s hold (`phase:steady`); the ramp includes the JVM warming up and is reported apart.
At the end every appointment the test users still hold is cancelled, so runs can be repeated.

## Run

From the repository root, with Docker running:

```bash
docker compose -f docker-compose.yml -f backend/load-tests/compose.load.yaml up -d --build
```

```bash
docker compose exec -T db psql -U "$POSTGRES_USER" -d "$POSTGRES_DB" < backend/load-tests/seed-load-users.sql
```

Run the scripts in k6's container on the stack's network. `DEMO_PASSWORD` is the demo accounts'
password from the header of `backend/src/main/resources/db/seed/R__demo_data.sql`.

```bash
docker run --rm -i --network smart-appointment_default -v "$PWD/backend/load-tests":/scripts -w /scripts -e API_URL=http://backend:8080/api/v1 -e DEMO_PASSWORD grafana/k6:2.4.0 run p1-p2-load.js
```

Use `capacity-race.js` the same way. Options (with `-e NAME=value`): `USERS` and `HOLD_SECONDS`
for the load test, `USERS`, `ROUNDS` and `CAPACITY` for the race. The first run after the backend
starts meets a cold JVM; run a short warm-up first (`-e USERS=60 -e HOLD_SECONDS=30`). Afterwards:

```bash
docker compose exec -T db psql -U "$POSTGRES_USER" -d "$POSTGRES_DB" < backend/load-tests/check-capacity.sql
```

An empty result means capacity was never exceeded. `make db-reset` removes the test customers.

## Results (2026-12-19)

Measured on an Intel MacBook (8 GB) with Colima (4 CPUs, 5 GB for all containers including k6),
backend and PostgreSQL capped by `compose.load.yaml`, demo data plus the 500 test customers, JVM
warmed up by an earlier run. Numbers are for the 180 s hold with 500 users.

| Requirement | Target | Measured | Result |
|---|---|---|---|
| P1 reads, 95th percentile | < 500 ms | 69 ms (median 11 ms) | Pass |
| P1 booking, reschedule, cancel, 95th percentile | < 1 s | 135 ms (median 22 ms) | Pass |
| P2 throughput with 500 users | ≥ 50 requests/s | 61 requests/s (10,995 in 180 s) | Pass |
| P2 error rate | < 1 % | 0 % (0 of 13,523) | Pass |
| P2 capacity, same slot booked by 100 users at once | 1 winner per slot | 5 winners in 5 rounds, 495 × 409 | Pass |
| P2 capacity, whole database after both tests | no overload | `check-capacity.sql` empty | Pass |

**Eq. 5 (M/M/c).** With the SRS assumptions (20 ms per request, c = 2) the model gives a mean
response time of 22.4 ms at 33 requests/s and 26.7 ms at 50 requests/s, as in SRS 2.6. At the
measured 61 requests/s (ρ = 0.61) it predicts 31.9 ms; the measured means were 21 ms for reads and
38 ms for writes, so the model's order of magnitude holds, with writes (row lock, several queries)
slower than the 20 ms assumption and reads faster.

**Earlier runs.** The first 500-user run failed P1 and P2: 27–30 % errors, waits of 30 s. The
cause was the appointment e-mail listener holding two pool connections during the SMTP send,
which deadlocked the 10-connection pool; it is fixed (see `docs/features/notification.md`). The
first run after that fix, on a freshly started JVM, still missed P1 (95th percentile 2.3 s for
reads, with 0 % errors and 55 requests/s); the warm runs after it passed. A production deployment
should warm up before taking traffic or be measured after a warm-up, as here.
