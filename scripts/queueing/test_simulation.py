import random
import statistics

import pytest

import simulation
from simulation import (
    EXPONENTIAL_CV,
    appointment_day,
    mm1_queue_wait,
    serve_day,
    service_minutes,
    simulate,
    walk_in_day,
)


def test_the_simulator_matches_the_mm1_formula_within_8_percent():
    # SRS 2.6: the simulation was checked against M/M/1 and stayed within 8 %.
    arrival_rate, service_rate = 1 / 25, 1 / 20
    formula = (arrival_rate / service_rate) / (service_rate - arrival_rate)
    simulated = mm1_queue_wait(arrival_rate, service_rate, 200_000, seed=1)
    assert simulated == pytest.approx(formula, rel=0.08)


@pytest.mark.parametrize("service_cv", [0.25, 0.4, EXPONENTIAL_CV])
def test_service_times_have_the_chosen_mean_and_variation(service_cv):
    rng = random.Random(5)
    draws = [service_minutes(rng, service_cv) for _ in range(50_000)]
    assert statistics.fmean(draws) == pytest.approx(20, rel=0.02)
    assert statistics.stdev(draws) / statistics.fmean(draws) == pytest.approx(service_cv, rel=0.05)


def test_customers_are_served_one_at_a_time_in_arrival_order():
    rng = random.Random(1)
    day = serve_day([0.0, 0.0, 0.0], rng, service_cv=0.4)
    assert day.waits[0] == 0
    assert day.waits[1] > 0 and day.waits[2] > day.waits[1]


def test_a_day_without_customers_has_no_waits_or_overtime():
    day = serve_day([], random.Random(1), service_cv=0.4)
    assert day.waits == [] and day.overtime == 0


def test_appointments_reduce_waiting_and_overtime():
    with_appointments = simulate(appointment_day, days=200, seed=1)
    without_appointments = simulate(walk_in_day, days=200, seed=1)
    assert with_appointments.mean_wait < without_appointments.mean_wait / 2
    assert with_appointments.mean_overtime < without_appointments.mean_overtime / 2


def test_the_default_variation_reproduces_srs_figure_9():
    # SRS 2.6: waiting 25.3 -> 6.5 min, overtime 34.3 -> 7.5 min over 500 days.
    without_appointments = simulate(walk_in_day, days=simulation.SRS_DAYS, seed=1)
    with_appointments = simulate(appointment_day, days=simulation.SRS_DAYS, seed=1)
    assert without_appointments.mean_wait == pytest.approx(25.3, rel=0.15)
    assert with_appointments.mean_wait == pytest.approx(6.5, rel=0.25)
    assert without_appointments.mean_overtime == pytest.approx(34.3, rel=0.15)
    assert with_appointments.mean_overtime == pytest.approx(7.5, rel=0.25)
