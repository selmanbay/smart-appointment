"""Discrete-event simulation of one staff member's day (SRS 2.6, Figure 9), with SimPy.

Compares a day of booked appointments with the same demand arriving without appointments:

- With appointments: 14 slots of 30 minutes from opening; a customer comes at the slot time
  unless they do not show up (23 %, Dantas et al., 2018).
- Without appointments: the customers who would have come arrive at random over the opening
  hours (a Poisson process for the day) and are served first come, first served.

Service times have a 30-minute mean. By default they are exponential, the usual queueing
assumption (M/M/1); our own services are not measured yet, so the run also repeats the comparison
for less variable times (a gamma distribution with a lower coefficient of variation, standard
deviation / mean) to show how much the result depends on it, and once with the spread and the
no-show share of public data sets (README). The simulator is first checked against the M/M/1
formula. Waiting time is service start minus arrival; overtime is how long the
last service runs past closing time.

    python simulation.py --days 500 --seed 1
"""

import argparse
import math
import random
import statistics
from dataclasses import dataclass

import simpy

SLOTS_PER_DAY = 14
SLOT_MINUTES = 30.0
MEAN_SERVICE_MINUTES = 30.0
NO_SHOW_RATE = 0.23
EXPONENTIAL_CV = 1.0
SENSITIVITY_CVS = (EXPONENTIAL_CV, 0.75, 0.5, 0.25)
CLINIC_LOG_SPREAD = 0.44  # Feng et al. (2022): lognormal fit of 6,637 consultations
OBSERVED_NO_SHOW_RATE = 0.20  # Hoppen (2017): 110,527 medical appointments
OPENING_MINUTES = SLOTS_PER_DAY * SLOT_MINUTES
SRS_DAYS = 500


@dataclass(frozen=True)
class Assumptions:
    """How long services take and how many customers stay away."""

    service_cv: float = EXPONENTIAL_CV
    no_show_rate: float = NO_SHOW_RATE
    log_spread: float | None = None  # lognormal service times when given; service_cv is unused


PUBLIC_DATA = Assumptions(no_show_rate=OBSERVED_NO_SHOW_RATE, log_spread=CLINIC_LOG_SPREAD)


@dataclass(frozen=True)
class DayResult:
    waits: list[float]  # minutes, one per customer served
    overtime: float  # minutes past closing time, 0 when finished on time


@dataclass(frozen=True)
class Summary:
    mean_wait: float
    mean_overtime: float


def service_minutes(rng: random.Random, assumptions: Assumptions) -> float:
    """A service time with a 30-minute mean and the assumed variation."""
    if assumptions.log_spread is not None:
        mean_log = math.log(MEAN_SERVICE_MINUTES) - assumptions.log_spread**2 / 2
        return rng.lognormvariate(mean_log, assumptions.log_spread)
    if assumptions.service_cv == EXPONENTIAL_CV:
        return rng.expovariate(1 / MEAN_SERVICE_MINUTES)
    shape = 1 / assumptions.service_cv**2
    return rng.gammavariate(shape, MEAN_SERVICE_MINUTES / shape)


def serve_day(
    arrival_times: list[float], rng: random.Random, assumptions: Assumptions
) -> DayResult:
    """Serves the customers arriving at the given minutes with one staff member, FIFO."""
    environment = simpy.Environment()
    staff = simpy.Resource(environment, capacity=1)
    waits: list[float] = []
    finish_times: list[float] = [0.0]

    def customer(arrival: float):
        yield environment.timeout(arrival)
        with staff.request() as turn:
            yield turn
            waits.append(environment.now - arrival)
            yield environment.timeout(service_minutes(rng, assumptions))
            finish_times.append(environment.now)

    for arrival in sorted(arrival_times):
        environment.process(customer(arrival))
    environment.run()
    return DayResult(waits, max(0.0, max(finish_times) - OPENING_MINUTES))


def appointment_day(rng: random.Random, assumptions: Assumptions) -> DayResult:
    arrivals = [
        slot * SLOT_MINUTES
        for slot in range(SLOTS_PER_DAY)
        if rng.random() >= assumptions.no_show_rate
    ]
    return serve_day(arrivals, rng, assumptions)


def walk_in_day(rng: random.Random, assumptions: Assumptions) -> DayResult:
    """The same expected demand, arriving as a Poisson process over the opening hours."""
    arrival_rate = SLOTS_PER_DAY * (1 - assumptions.no_show_rate) / OPENING_MINUTES
    arrivals: list[float] = []
    time = rng.expovariate(arrival_rate)
    while time < OPENING_MINUTES:
        arrivals.append(time)
        time += rng.expovariate(arrival_rate)
    return serve_day(arrivals, rng, assumptions)


def simulate(day, days: int, seed: int, assumptions: Assumptions) -> Summary:
    rng = random.Random(seed)
    results = [day(rng, assumptions) for _ in range(days)]
    return Summary(
        statistics.fmean(wait for result in results for wait in result.waits),
        statistics.fmean(result.overtime for result in results),
    )


def mm1_queue_wait(arrival_rate: float, service_rate: float, customers: int, seed: int) -> float:
    """Mean queue wait of a long M/M/1 run, to compare with rho / (mu - lambda)."""
    rng = random.Random(seed)
    arrivals: list[float] = []
    time = 0.0
    for _ in range(customers):
        time += rng.expovariate(arrival_rate)
        arrivals.append(time)
    environment = simpy.Environment()
    server = simpy.Resource(environment, capacity=1)
    waits: list[float] = []

    def customer(arrival: float):
        yield environment.timeout(arrival)
        with server.request() as turn:
            yield turn
            waits.append(environment.now - arrival)
            yield environment.timeout(rng.expovariate(service_rate))

    for arrival in arrivals:
        environment.process(customer(arrival))
    environment.run()
    return statistics.fmean(waits)


def print_comparison(label: str, days: int, seed: int, assumptions: Assumptions) -> None:
    walk_in = simulate(walk_in_day, days, seed, assumptions)
    booked = simulate(appointment_day, days, seed, assumptions)
    print(
        f"{label:>11} | {walk_in.mean_wait:8.1f} / {walk_in.mean_overtime:8.1f} | "
        f"{booked.mean_wait:6.1f} / {booked.mean_overtime:6.1f}"
    )


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    parser.add_argument("--days", type=int, default=SRS_DAYS)
    parser.add_argument("--seed", type=int, default=1)
    arguments = parser.parse_args()

    arrival_rate, service_rate = 1 / 37.5, 1 / MEAN_SERVICE_MINUTES
    formula = (arrival_rate / service_rate) / (service_rate - arrival_rate)
    simulated = mm1_queue_wait(arrival_rate, service_rate, 200_000, arguments.seed)
    print(
        f"M/M/1 check (rho = 0.8): formula W_q = {formula:.1f} min, "
        f"simulated {simulated:.1f} min, difference {abs(simulated - formula) / formula:.1%}"
    )
    print(f"{arguments.days} days per run; minutes as wait / overtime")
    print(" service CV | without appointments | with appointments")
    for service_cv in SENSITIVITY_CVS:
        print_comparison(
            f"{service_cv:g}", arguments.days, arguments.seed, Assumptions(service_cv=service_cv)
        )
    print_comparison("public data", arguments.days, arguments.seed, PUBLIC_DATA)


if __name__ == "__main__":
    main()
