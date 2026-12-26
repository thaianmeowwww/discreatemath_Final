import pytest

from core.collusion import (
    compute_wollack_omega_irt,
    detect_collusion_pairs,
    detect_collusion_wollack_irt,
    evaluate_false_positive_rate,
)
from core.milp_assembly import _greedy_fallback_assembly, assemble_parallel_exams_milp
from core.permutations import (
    count_derangements,
    gilbert_varshamov_bound,
    hamming_ball_size,
    hamming_distance,
    latin_square_codes,
    martinez_derangement,
    rejection_derangement,
    singleton_bound,
)


def test_collusion_empty_inputs_and_multiple_testing_paths():
    empty_key_pair = [
        {"id": "SV1", "r": 0, "c": 0, "answers": [], "key": []},
        {"id": "SV2", "r": 0, "c": 1, "answers": [], "key": []},
    ]
    assert detect_collusion_pairs(empty_key_pair) == []
    assert detect_collusion_wollack_irt([], [])["tested_edges"] == 0

    key = ["A"] * 20
    items = [(1.0, 0.0)] * len(key)
    students = [
        {"id": "SV1", "r": 0, "c": 0, "answers": ["B"] * 20, "key": key},
        {"id": "SV2", "r": 0, "c": 1, "answers": ["B"] * 20, "key": key},
    ]
    flagged = detect_collusion_wollack_irt(students, items, correction="bh")["flagged"]
    assert len(flagged) == 1
    assert flagged[0]["status"] == "NGHI_VAN_SAO_CHEP"
    assert "p_adjusted" in flagged[0]

    students[1]["answers"] = ["C"] * 20
    assert detect_collusion_wollack_irt(students, items, correction="bh")["flagged"] == []

    with pytest.raises(ValueError):
        compute_wollack_omega_irt(["A"], ["A"], ["A", "A"], 0.0, [(1.0, 0.0)] * 2)

    empty_trials = evaluate_false_positive_rate(rows=0, cols=0, num_items=0, trials=0)
    assert empty_trials["total_edges_tested"] == 0
    assert empty_trials["edge_fpr"] == 0.0
    assert empty_trials["family_wise_error_rate"] == 0.0
    with pytest.raises(ValueError, match="không được âm"):
        evaluate_false_positive_rate(rows=-1)


def test_greedy_fallback_assembly_and_validation():
    topic, level = "Logic", "Intro"
    pool = [
        {"id": f"Q{i}", "topic": topic, "level": level, "a_param": 1.0, "b_param": 0.0}
        for i in range(4)
    ]
    matrix = {(topic, level): 1}
    result = _greedy_fallback_assembly(pool, 2, matrix, [0.0], [0.1])
    assert result["solver"] == "Greedy-Snake-Fallback"
    assert len(result["forms"]) == 2
    assert set(result["forms"][0]).isdisjoint(result["forms"][1])

    with pytest.raises(ValueError, match="Không đủ câu hỏi"):
        _greedy_fallback_assembly(pool[:1], 2, matrix, [0.0], [0.1])
    with pytest.raises(ValueError, match="phải >="):
        assemble_parallel_exams_milp(pool, 0, matrix)
    with pytest.raises(ValueError, match="không được rỗng"):
        assemble_parallel_exams_milp([], 1, matrix)
    with pytest.raises(ValueError, match="Không đủ câu hỏi"):
        assemble_parallel_exams_milp(pool[:1], 2, matrix)
    with pytest.raises(ValueError, match="cùng độ dài"):
        assemble_parallel_exams_milp(pool, 1, matrix, theta_grid=[0.0], target_tif=[])


def test_permutation_validation_and_boundaries():
    with pytest.raises(ValueError):
        count_derangements(-1)
    with pytest.raises(ValueError):
        rejection_derangement([1])
    with pytest.raises(ValueError):
        martinez_derangement([1])
    with pytest.raises(ValueError):
        hamming_distance([1], [1, 2])
    with pytest.raises(ValueError):
        latin_square_codes(1, 1)
    with pytest.raises(ValueError):
        latin_square_codes(4, 0)

    assert hamming_ball_size(4, -1) == 0
    assert gilbert_varshamov_bound(4, 1) == 24
    assert gilbert_varshamov_bound(4, 5) == 1
    assert singleton_bound(4, 1) == 24
    assert singleton_bound(4, 5) == 1
