# Queueing analysis

Python scripts for the queueing models of SRS 2.6. They run outside the application; the
application's own waiting-time estimate (Eq. 1–4) lives in `backend/.../estimation/`.

| File | Model | SRS |
|---|---|---|
| `erlang_c.py` | M/M/c (Erlang C) of the backend's request queue | Eq. 5, P1, P2 |
| `simulation.py` | SimPy discrete-event simulation of one staff member's day, with and without appointments | 2.6, Figure 9 |
| `test_*.py` | pytest checks of both | |

## Run

With Docker, from this folder (Python 3.13, versions pinned in `requirements.txt`):

```bash
docker run --rm -v "$PWD":/q -w /q python:3.13-slim sh -c "pip install -q -r requirements.txt && python -m pytest -q -p no:cacheprovider && python erlang_c.py --measured-rate 61.1 && python simulation.py"
```

## Eq. 5: the request queue

With the SRS assumptions (20 ms per request, so μ = 50 requests/s per worker, and c = 2):

| λ (requests/s) | ρ | P_W | W |
|---|---|---|---|
| 33 (Little's law peak estimate) | 0.33 | 0.164 | 22.4 ms |
| 50 (P2 target) | 0.50 | 0.333 | 26.7 ms |
| 61.1 (measured in the load test) | 0.61 | 0.463 | 31.9 ms |

The first two rows are the values quoted in SRS 2.6. The load test (`backend/load-tests/`) measured
mean response times of 21 ms for reads and 38 ms for writes at 61 requests/s.

## Simulation: do appointments reduce waiting?

One staff member, 21 slots of 20 minutes (a 420-minute day), 23 % no-shows, 500 simulated days,
seed 1. Without appointments, the customers who would have come arrive as a Poisson process over
the day. Service times have a 20-minute mean.

The SRS does not state the service-time distribution. With exponential times (variation 1) waits
are far longer than SRS Figure 9; a gamma distribution with a coefficient of variation of 0.4
reproduces it, so 0.4 is the default (`--service-cv` changes it):

| Service-time variation | Without appointments: wait / overtime | With appointments: wait / overtime |
|---|---|---|
| SRS Figure 9 | 25.3 / 34.3 min | 6.5 / 7.5 min |
| 0.4 (default) | 26.5 / 33.4 min | 6.2 / 8.6 min |
| 1.0 (exponential) | 35.6 / 49.9 min | 21.8 / 27.6 min |

Before the comparison the simulator is checked against the M/M/1 formula (ρ = 0.8, 200,000
customers): W_q = 80.0 min by formula, 78.6 min simulated, a 1.7 % difference (SRS: below 8 %).

## Comparison with measured data

SRS 2.6 says these model results will be compared with measured data. The analytics endpoint
(`GET /api/v1/organizations/{id}/analytics`, owner screen) now reports, for any period, the
measured mean wait, the no-show rate, occupancy (Eq. 2) and how far the Eq. 4 estimate was from
the measured wait (`meanEstimatedWaitMinutes`, `meanEstimationErrorMinutes`). With real use, the
measured no-show rate and the spread of service durations can replace the assumed 23 % and 0.4.
