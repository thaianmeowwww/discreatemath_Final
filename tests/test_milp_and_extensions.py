from core.collusion import compute_wollack_omega_irt, detect_collusion_wollack_irt, evaluate_false_positive_rate
from core.irt import check_mle_existence, log_likelihood_derivatives
from core.milp_assembly import assemble_parallel_exams_milp
from core.permutations import latin_square_codes, rejection_derangement
from core.question_generator import (
    generate_kings_coloring_question,
    generate_question_bank,
    generate_singleton_bound_question,
)
from core.seating import build_kings_graph, explicit_chebyshev_coloring, find_max_clique_bron_kerbosch


def test_rejection_derangement_and_latin():
    items = [1, 2, 3, 4, 5]
    perm, attempts = rejection_derangement(items, seed=42)
    assert attempts >= 1
    assert all(perm[i] != items[i] for i in range(len(items)))
    codes = latin_square_codes(6, 4, seed=42)
    assert len(codes) == 4


def test_explicit_chebyshev_and_bron_kerbosch():
    res = explicit_chebyshev_coloring(4, 5, radius=1)
    assert res["chromatic_number"] == 4
    assert res["acr_percent"] == 0.0
    adj = build_kings_graph(3, 3, {(1, 1)}, radius=1)
    assert find_max_clique_bron_kerbosch(adj) == 3


def test_irt_concavity_and_mle_existence():
    assert check_mle_existence([1, 1, 1])["exists_finite_mle"] is False
    assert check_mle_existence([0, 0, 0])["exists_finite_mle"] is False
    assert check_mle_existence([1, 0, 1])["exists_finite_mle"] is True
    _, _, hess = log_likelihood_derivatives(0.5, [1, 0, 1], [(1.2, -0.5), (1.0, 0.0), (1.5, 0.8)])
    assert hess < 0.0


def test_milp_parallel_assembly():
    bank = generate_question_bank(120, seed=42)
    res = assemble_parallel_exams_milp(
        item_pool=bank,
        num_forms=2,
        matrix_spec={("Tổ hợp & Hoán vị", "Nhận biết"): 2, ("Lý thuyết Đồ thị", "Thông hiểu"): 2},
    )
    assert res["num_forms"] == 2
    assert len(res["forms"][0]) == 4
    assert set(res["forms"][0]).isdisjoint(set(res["forms"][1]))


def test_wollack_omega_irt_and_fpr():
    items = [(1.2, 0.0)] * 20
    key = ["A"] * 20
    stat = compute_wollack_omega_irt(["B"] * 15 + ["A"] * 5, ["B"] * 15 + ["A"] * 5, key, 0.0, items)
    assert stat["omega"] > 3.0
    fpr = evaluate_false_positive_rate(rows=3, cols=3, num_items=20, alpha=0.01, trials=5, seed=42)
    assert fpr["edge_fpr"] <= 0.05


def test_extra_parameterized_templates():
    q1 = generate_kings_coloring_question(2)
    assert q1["answer"] == q1["verified_answer"] == "9"
    q2 = generate_singleton_bound_question(6, 4)
    assert q2["answer"] == q2["verified_answer"] == "120"
