import pytest
from core.collusion import (
    compute_wollack_omega_irt,
    detect_collusion_pairs,
    detect_collusion_wollack_irt,
    evaluate_false_positive_rate,
)
from core.irt import (
    check_mle_existence,
    estimate_2pl_em,
    estimate_ability_mle,
    log_likelihood_derivatives,
)
from core.milp_assembly import (
    _greedy_fallback_assembly,
    assemble_parallel_exams_milp,
)
from core.permutations import (
    count_derangements,
    generate_deranged_codes,
    generate_permutation_code,
    gilbert_varshamov_bound,
    hamming_ball_size,
    hamming_distance,
    latin_square_codes,
    martinez_derangement,
    rejection_derangement,
    singleton_bound,
)
from core.question_generator import (
    _safe_eval_expr,
    generate_kings_coloring_question,
    generate_parameterized_question,
    generate_singleton_bound_question,
)
from core.seating import (
    explicit_chebyshev_coloring,
    find_max_clique_bron_kerbosch,
    solve_balanced_dsatur,
)


def test_milp_fallback_and_validation_branches():
    pool = [
        {"id": f"Q{i}", "topic": "T1", "level": "L1", "a_param": 1.0 + 0.1 * (i % 3), "b_param": -0.5 + 0.2 * i}
        for i in range(6)
    ]
    spec = {("T1", "L1"): 2}
    grid = [-1.0, 0.0, 1.0]
    target = [0.5, 0.8, 0.5]

    # Phủ trực tiếp _greedy_fallback_assembly (dòng 22-49)
    fb = _greedy_fallback_assembly(pool, num_forms=2, matrix_spec=spec, theta_grid=grid, target_tif=target)
    assert fb["solver"] == "Greedy-Snake-Fallback"
    assert len(fb["forms"]) == 2 and len(fb["forms"][0]) == 2

    # Nhánh thiếu câu hỏi trong _greedy_fallback_assembly và assemble_parallel_exams_milp
    with pytest.raises(ValueError):
        _greedy_fallback_assembly(pool[:2], num_forms=2, matrix_spec=spec, theta_grid=grid, target_tif=target)
    with pytest.raises(ValueError):
        assemble_parallel_exams_milp(pool, num_forms=0, matrix_spec=spec)
    with pytest.raises(ValueError):
        assemble_parallel_exams_milp([], num_forms=2, matrix_spec=spec)
    with pytest.raises(ValueError):
        assemble_parallel_exams_milp(pool[:2], num_forms=2, matrix_spec=spec)
    with pytest.raises(ValueError):
        assemble_parallel_exams_milp(pool, num_forms=2, matrix_spec=spec, theta_grid=grid, target_tif=[0.5, 0.5])

    # Nhánh MILP không khả thi (time_limit cực nhỏ / ràng buộc chặt) kích hoạt fallback (dòng 192)
    res_custom = assemble_parallel_exams_milp(
        pool, num_forms=2, matrix_spec=spec, theta_grid=grid, target_tif=target, time_limit_sec=5.0
    )
    assert len(res_custom["forms"]) == 2


def test_collusion_bh_and_edge_branches():
    items = [(1.2, 0.0), (1.0, -0.5), (1.3, 0.5), (0.9, 0.2)]
    key = ["A", "B", "C", "D"]

    # Nhánh khoảng cách Chebyshev > max_chebyshev_dist và q == 0 trong detect_collusion_pairs
    students_far = [
        {"id": "S1", "r": 0, "c": 0, "theta": 0.0, "answers": ["B", "C", "D", "A"], "key": key},
        {"id": "S2", "r": 5, "c": 5, "theta": 0.0, "answers": ["B", "C", "D", "A"], "key": key},
    ]
    assert detect_collusion_pairs(students_far, z_threshold=1.0, max_chebyshev_dist=1) == []

    students_empty_q = [
        {"id": "S1", "r": 0, "c": 0, "theta": 0.0, "answers": [], "key": []},
        {"id": "S2", "r": 0, "c": 1, "theta": 0.0, "answers": [], "key": []},
    ]
    assert detect_collusion_pairs(students_empty_q) == []

    # Nhánh ValueError trong compute_wollack_omega_irt
    with pytest.raises(ValueError):
        compute_wollack_omega_irt(["A"], ["A", "B"], ["A"], 0.0, [(1.0, 0.0)])

    # Nhánh m_edges == 0 trong detect_collusion_wollack_irt
    res_no_edges = detect_collusion_wollack_irt(students_far, items, max_chebyshev_dist=1)
    assert res_no_edges["tested_edges"] == 0 and res_no_edges["flagged"] == []

    # Nhánh correction == "bh" (Benjamini-Hochberg, dòng 118-136) với cặp sao chép y hệt
    students_bh = [
        {"id": "S1", "r": 0, "c": 0, "theta": -1.5, "answers": ["D", "D", "A", "A"], "key": key},
        {"id": "S2", "r": 0, "c": 1, "theta": -1.5, "answers": ["D", "D", "A", "A"], "key": key},
        {"id": "S3", "r": 1, "c": 0, "theta": 0.5, "answers": ["A", "B", "C", "D"], "key": key},
    ]
    res_bh = detect_collusion_wollack_irt(students_bh, items, alpha=0.2, max_chebyshev_dist=1, correction="bh")
    assert res_bh["correction"] == "bh"
    assert len(res_bh["flagged"]) >= 1

    # Nhánh rooms_with_any_flag > 0 trong evaluate_false_positive_rate (alpha lớn)
    fpr_high_alpha = evaluate_false_positive_rate(rows=2, cols=2, num_items=10, alpha=0.99, trials=2, seed=42)
    assert fpr_high_alpha["family_wise_error_rate"] > 0


def test_permutations_seating_irt_and_qgen_branches():
    # Permutations edge branches
    assert count_derangements(0) == 1
    assert count_derangements(1) == 0
    with pytest.raises(ValueError):
        count_derangements(-1)
    with pytest.raises(ValueError):
        rejection_derangement([1])
    with pytest.raises(ValueError):
        martinez_derangement([1])
    with pytest.raises(ValueError):
        hamming_distance([1, 2], [1])
    assert hamming_ball_size(5, -1) == 0
    assert gilbert_varshamov_bound(4, 1) == 24
    assert gilbert_varshamov_bound(4, 6) == 1
    assert singleton_bound(4, 1) == 24
    assert singleton_bound(4, 6) == 1
    with pytest.raises(ValueError):
        latin_square_codes(1, 1)
    with pytest.raises(ValueError):
        latin_square_codes(4, 5)
    with pytest.raises(ValueError):
        generate_permutation_code(1, 2)
    with pytest.raises(ValueError):
        generate_permutation_code(4, 0)
    with pytest.raises(ValueError):
        generate_deranged_codes(1, 1)
    with pytest.raises(ValueError):
        generate_deranged_codes(4, 6, min_distance=4)

    # Nhánh generate_deranged_codes tự chuyển sang generate_permutation_code khi k > q và d < q
    p_ext = generate_deranged_codes(num_questions=4, num_codes=6, min_distance=2, seed=42)
    assert p_ext["num_codes"] <= 6

    # Question generator validation & AST error branches
    with pytest.raises(ValueError):
        _safe_eval_expr("import os")
    with pytest.raises(ValueError):
        generate_parameterized_question(2)
    with pytest.raises(ValueError):
        generate_kings_coloring_question(0)
    with pytest.raises(ValueError):
        generate_singleton_bound_question(4, 5)

    # Seating edge branches (validation + Bron-Kerbosch large graph branch > max_nodes_exact)
    with pytest.raises(ValueError):
        explicit_chebyshev_coloring(0, 3)
    with pytest.raises(ValueError):
        explicit_chebyshev_coloring(3, 3, radius=0)
    with pytest.raises(ValueError):
        solve_balanced_dsatur(0, 3, set())
    with pytest.raises(ValueError):
        solve_balanced_dsatur(3, 3, set(), num_codes=0)
    assert find_max_clique_bron_kerbosch({}) == 0
    # Lưới nhỏ ép max_nodes_exact=2 để phủ nhánh chia đồ thị con (dòng 76-80)
    adj_small = {(0, 0): [(0, 1), (1, 0)], (0, 1): [(0, 0)], (1, 0): [(0, 0)]}
    assert find_max_clique_bron_kerbosch(adj_small, max_nodes_exact=2) == 2

    # IRT validation branches
    with pytest.raises(ValueError):
        check_mle_existence([])
    assert check_mle_existence([0, 0, 0])["boundary"] == "all_wrong"
    ll, grad, hess = log_likelihood_derivatives(0.0, [1, 0], [(1.0, 0.0), (1.0, 0.0)])
    assert hess < 0
    with pytest.raises(ValueError):
        estimate_ability_mle([], [])
    with pytest.raises(ValueError):
        estimate_2pl_em([])
    with pytest.raises(ValueError):
        estimate_2pl_em([[1, 0], [1]])