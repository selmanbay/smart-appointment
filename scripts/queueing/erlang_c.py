"""SRS Eq. 5: the M/M/c model of the backend's request queue (P1, P2).

Poisson arrivals at rate lambda, exponential service at rate mu per worker and c workers
(Gross et al., 2008). Run it to reproduce the figures quoted in SRS 2.6 and to compare the
model with a measured request rate:

    python erlang_c.py --measured-rate 61.1
"""

import argparse
import math
from dataclasses import dataclass

SRS_SERVICE_RATE = 50.0  # 20 ms per request
SRS_WORKERS = 2
SRS_ARRIVAL_RATES = (33.0, 50.0)  # Little's law estimate and the P2 target, requests/s
MILLISECONDS_PER_SECOND = 1000.0


@dataclass(frozen=True)
class QueueMetrics:
    utilisation: float  # rho = lambda / (c * mu)
    wait_probability: float  # P_W, Erlang C
    mean_queue_wait: float  # W_q, seconds
    mean_response_time: float  # W = W_q + 1 / mu, seconds


def erlang_c(arrival_rate: float, service_rate: float, workers: int) -> QueueMetrics:
    """Eq. 5. The queue must be stable: lambda < c * mu."""
    if arrival_rate <= 0 or service_rate <= 0 or workers < 1:
        raise ValueError("rates must be positive and there must be at least one worker")
    offered_load = arrival_rate / service_rate  # a = lambda / mu
    utilisation = offered_load / workers
    if utilisation >= 1:
        raise ValueError("unstable queue: arrival rate must be below workers * service rate")
    waiting_term = offered_load**workers / (math.factorial(workers) * (1 - utilisation))
    idle_terms = sum(offered_load**k / math.factorial(k) for k in range(workers))
    wait_probability = waiting_term / (idle_terms + waiting_term)
    mean_queue_wait = wait_probability / (workers * service_rate - arrival_rate)
    return QueueMetrics(
        utilisation, wait_probability, mean_queue_wait, mean_queue_wait + 1 / service_rate
    )


def describe(arrival_rate: float) -> str:
    metrics = erlang_c(arrival_rate, SRS_SERVICE_RATE, SRS_WORKERS)
    return (
        f"lambda = {arrival_rate:5.1f} requests/s  rho = {metrics.utilisation:.2f}  "
        f"P_W = {metrics.wait_probability:.3f}  "
        f"W = {metrics.mean_response_time * MILLISECONDS_PER_SECOND:.1f} ms"
    )


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    parser.add_argument("--measured-rate", type=float, help="request rate from the load test")
    arguments = parser.parse_args()
    print(f"M/M/c with mu = {SRS_SERVICE_RATE:g} requests/s per worker, c = {SRS_WORKERS}")
    for arrival_rate in SRS_ARRIVAL_RATES:
        print(describe(arrival_rate))
    if arguments.measured_rate is not None:
        print("measured: " + describe(arguments.measured_rate))


if __name__ == "__main__":
    main()
