import pytest
from core.irt import logistic_2pl, estimate_ability_mle, estimate_2pl_em, simulate_2pl_responses
from core.collusion import detect_collusion_pairs


def test_icc_monotonicity():
    assert logistic_2pl(-2.0, 1.5, 0.0) < logistic_2pl(0.0, 1.5, 0.0) < logistic_2pl(2.0, 1.5, 0.0)


def test_newton_ability_boundary():
    items = [(1.2, -1.0), (1.0, 0.0), (1.4, 1.0)]
    th_all_one = estimate_ability_mle([1, 1, 1], items)
    th_all_zero = estimate_ability_mle([0, 0, 0], items)
    assert th_all_one > th_all_zero
    assert -4.0 <= th_all_zero <= 4.0


def test_em_2pl_runs_and_estimates():
    mat, _ = simulate_2pl_responses(num_students=60, items=[(1.0, -0.5), (1.5, 0.0), (1.2, 0.8)], seed=42)
    out = estimate_2pl_em(mat, max_iter=5)
    assert len(out["items"]) == 3
    assert len(out["thetas"]) == 60
    assert len(out["tif_curve"]) > 0


def test_collusion_dual_filter():
    key = ["A"] * 20
    # Cặp ngồi gần nhau (dist = 1) và trùng nhiều đáp án sai
    s1 = {"id": "SV1", "r": 0, "c": 0, "answers": ["B"] * 12 + ["A"] * 8, "key": key}
    s2 = {"id": "SV2", "r": 0, "c": 1, "answers": ["B"] * 12 + ["A"] * 8, "key": key}
    # Thí sinh ngồi xa (dist = 5) -> không gắn cờ
    s3 = {"id": "SV3", "r": 5, "c": 5, "answers": ["B"] * 12 + ["A"] * 8, "key": key}
    flagged = detect_collusion_pairs([s1, s2, s3], z_threshold=3.0, max_chebyshev_dist=2)
    assert len(flagged) == 1
    assert flagged[0]["student_1"] == "SV1"
    assert flagged[0]["student_2"] == "SV2"
