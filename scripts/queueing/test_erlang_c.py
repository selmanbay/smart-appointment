import pytest

from erlang_c import erlang_c

MS = 1000.0


def test_reproduces_the_srs_figures():
    # SRS 2.6: W is about 22 ms at 33 requests/s and about 27 ms at 50 requests/s.
    assert erlang_c(33, 50, 2).mean_response_time * MS == pytest.approx(22.4, abs=0.05)
    assert erlang_c(50, 50, 2).mean_response_time * MS == pytest.approx(26.7, abs=0.05)
    assert erlang_c(50, 50, 2).utilisation == pytest.approx(0.5)


def test_one_worker_is_the_mm1_formula():
    # M/M/1: P_W = rho and W_q = rho / (mu - lambda).
    metrics = erlang_c(30, 50, 1)
    assert metrics.wait_probability == pytest.approx(0.6)
    assert metrics.mean_queue_wait == pytest.approx(0.6 / 20)


def test_more_workers_never_wait_longer():
    waits = [erlang_c(40, 50, workers).mean_queue_wait for workers in (1, 2, 3)]
    assert waits == sorted(waits, reverse=True)


@pytest.mark.parametrize("arrival_rate", [100, 150])
def test_rejects_an_unstable_queue(arrival_rate):
    with pytest.raises(ValueError):
        erlang_c(arrival_rate, 50, 2)


def test_response_time_is_at_least_the_service_time():
    assert erlang_c(1, 50, 2).mean_response_time >= 1 / 50
