from hypothesis import given, strategies as st
from core.permutations import fisher_yates_shuffle
from core.seating import solve_balanced_dsatur
from core.irt import logistic_2pl


@given(st.integers(min_value=2, max_value=30), st.integers(min_value=0, max_value=1000))
def test_prop_permutation_integrity(q, seed):
    items = list(range(1, q + 1))
    shuffled = fisher_yates_shuffle(items, seed=seed)
    assert sorted(shuffled) == items


@given(st.integers(min_value=2, max_value=6), st.integers(min_value=2, max_value=6))
def test_prop_seating_zero_conflict_with_4_codes(rows, cols):
    res = solve_balanced_dsatur(rows, cols, set(), num_codes=4, radius=1)
    assert res["acr_percent"] == 0.0
    assert res["active_seats"] == rows * cols


@given(
    st.floats(min_value=-3.0, max_value=3.0),
    st.floats(min_value=0.2, max_value=2.5),
    st.floats(min_value=-2.0, max_value=2.0),
)
def test_prop_icc_increasing(theta, a, b):
    assert logistic_2pl(theta + 0.5, a, b) > logistic_2pl(theta, a, b)
