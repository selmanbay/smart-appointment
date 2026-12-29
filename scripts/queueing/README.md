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

One staff member, 14 slots of 30 minutes (a 420-minute day), 23 % no-shows, 500 simulated days,
seed 1. Without appointments, the customers who would have come arrive as a Poisson process over
the day. Service times have a 30-minute mean.

By default service times are exponential, the usual queueing assumption, which the M/M/1 check
also uses. How variable the times of our own services are is not measured yet, so every run repeats
the comparison for less variable times (gamma distribution, coefficient of variation = standard
deviation / mean). The last row uses public data instead of assumptions: lognormal times with the
spread of 6,637 consultations of an outpatient clinic (standard deviation of the logarithm 0.44)
and the 20 % no-shows of 110,527 medical appointments. Only these two rates are used; the mean
stays 30 minutes and no rows of the data sets are in this repository.

| Service-time variation | Without appointments: wait / overtime | With appointments: wait / overtime |
|---|---|---|
| 1.0 (exponential, default) | 41.5 / 59.7 min | 23.6 / 37.1 min |
| 0.75 | 38.2 / 52.7 min | 18.8 / 27.4 min |
| 0.5 | 35.6 / 48.6 min | 11.1 / 15.9 min |
| 0.25 | 32.6 / 44.9 min | 5.1 / 6.8 min |
| public data (lognormal 0.44, 20 % no-shows) | 37.5 / 49.3 min | 9.7 / 14.8 min |

Appointments reduce both waiting and overtime at every level; the more regular the service
times, the larger the gain. The preliminary model in SRS Figure 9 (25.3 → 6.5 min wait,
34.3 → 7.5 min overtime) used 21 slots of 20 minutes, so its values are not directly comparable
with this table; its other settings were not kept.

Before the comparison the simulator is checked against the M/M/1 formula (ρ = 0.8, 200,000
customers): W_q = 120.0 min by formula, 118.0 min simulated, a 1.7 % difference (SRS: below 8 %).

Sources of the public data:

- Feng, H., Jia, Y., Zhou, S., Chen, H., & Huang, T. (2022). *A dataset of service time and related
  patient characteristics from an outpatient clinic*. Zenodo. <https://doi.org/10.5281/zenodo.7484205>
- Hoppen, J. (2017). *Medical appointment no shows*. Kaggle.
  <https://www.kaggle.com/datasets/joniarroba/noshowappointments>

## Comparison with measured data

SRS 2.6 says these model results will be compared with measured data. The analytics endpoint
(`GET /api/v1/organizations/{id}/analytics`, owner screen) now reports, for any period, the
measured mean wait, the no-show rate, occupancy (Eq. 2) and how far the Eq. 4 estimate was from
the measured wait (`meanEstimatedWaitMinutes`, `meanEstimationErrorMinutes`). With real use, the
measured no-show rate and the spread of service durations can replace the assumed 23 %, the
exponential service times and the public data.
