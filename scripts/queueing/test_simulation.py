import math
import random
import statistics

import pytest

import simulation
from simulation import (
    EXPONENTIAL_CV,
    PUBLIC_DATA,
    Assumptions,
    appointment_day,
    mm1_queue_wait,
    serve_day,
    service_minutes,
    simulate,
    walk_in_day,
)


def test_the_simulator_matches_the_mm1_formula_within_8_percent():
    # SRS 2.6: the simulation was checked against M/M/1 and stayed within 8 %.
    arrival_rate, service_rate = 1 / 37.5, 1 / simulation.MEAN_SERVICE_MINUTES
    formula = (arrival_rate / service_rate) / (service_rate - arrival_rate)
    simulated = mm1_queue_wait(arrival_rate, service_rate, 200_000, seed=1)
    assert simulated == pytest.approx(formula, rel=0.08)


@pytest.mark.parametrize("service_cv", [0.25, 0.4, EXPONENTIAL_CV])
def test_service_times_have_the_chosen_mean_and_variation(service_cv):
    rng = random.Random(5)
    draws = [service_minutes(rng, Assumptions(service_cv)) for _ in range(50_000)]
    assert statistics.fmean(draws) == pytest.approx(simulation.MEAN_SERVICE_MINUTES, rel=0.02)
    assert statistics.stdev(draws) / statistics.fmean(draws) == pytest.approx(service_cv, rel=0.05)


def test_public_data_gives_lognormal_times_with_the_measured_spread():
    rng = random.Random(5)
    draws = [service_minutes(rng, PUBLIC_DATA) for _ in range(50_000)]
    assert statistics.fmean(draws) == pytest.approx(simulation.MEAN_SERVICE_MINUTES, rel=0.02)
    assert statistics.stdev(map(math.log, draws)) == pytest.approx(0.44, rel=0.02)


def test_customers_are_served_one_at_a_time_in_arrival_order():
    rng = random.Random(1)
    day = serve_day([0.0, 0.0, 0.0], rng, Assumptions(0.4))
    assert day.waits[0] == 0
    assert day.waits[1] > 0 and day.waits[2] > day.waits[1]


def test_a_day_without_customers_has_no_waits_or_overtime():
    day = serve_day([], random.Random(1), Assumptions(0.4))
    assert day.waits == [] and day.overtime == 0


@pytest.mark.parametrize(
    "assumptions", [*map(Assumptions, simulation.SENSITIVITY_CVS), PUBLIC_DATA]
)
def test_appointments_reduce_waiting_and_overtime_whatever_the_variation(assumptions):
    with_appointments = simulate(appointment_day, 200, 1, assumptions)
    without_appointments = simulate(walk_in_day, 200, 1, assumptions)
    assert with_appointments.mean_wait < without_appointments.mean_wait
    assert with_appointments.mean_overtime < without_appointments.mean_overtime


def test_less_variable_service_times_mean_shorter_waits():
    waits = [
        simulate(appointment_day, 200, 1, Assumptions(service_cv)).mean_wait
        for service_cv in simulation.SENSITIVITY_CVS
    ]
    assert waits == sorted(waits, reverse=True)
