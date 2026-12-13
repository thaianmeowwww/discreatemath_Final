import pytest
from core.seating import build_kings_graph, solve_balanced_dsatur


def test_kings_graph_3x4_with_broken():
    broken = {(1, 1), (1, 2)}
    res = solve_balanced_dsatur(3, 4, broken, num_codes=4, radius=1)
    assert res["active_seats"] == 10
    assert res["acr_percent"] == 0.0
    counts = list(res["color_counts"].values())
    assert max(counts) - min(counts) <= 1


def test_kings_graph_radius_2_requires_9_colors():
    res = solve_balanced_dsatur(4, 4, set(), num_codes=9, radius=2)
    assert res["acr_percent"] == 0.0
    assert res["active_seats"] == 16


def test_seating_invalid_dimensions():
    with pytest.raises(ValueError):
        solve_balanced_dsatur(0, 4, set(), num_codes=4, radius=1)
    with pytest.raises(ValueError):
        solve_balanced_dsatur(4, 4, set(), num_codes=0, radius=1)
