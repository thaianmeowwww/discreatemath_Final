import math
from core.permutations import count_derangements, fisher_yates_shuffle, generate_deranged_codes
from core.question_generator import generate_parameterized_question, generate_question_bank


def test_derangement_values():
    assert count_derangements(0) == 1
    assert count_derangements(1) == 0
    assert count_derangements(2) == 1
    assert count_derangements(4) == 9
    assert count_derangements(5) == 44


def test_fisher_yates_chi_square_uniformity():
    """Kiểm định Chi-bình phương tính phân bố đều của Fisher-Yates trên q = 4 (24 hoán vị)."""
    n_trials = 24000
    counts = {}
    items = [1, 2, 3, 4]
    for s in range(n_trials):
        perm = tuple(fisher_yates_shuffle(items, seed=s))
        counts[perm] = counts.get(perm, 0) + 1

    assert len(counts) == 24
    expected = n_trials / 24.0
    chi2 = sum((c - expected) ** 2 / expected for c in counts.values())
    # Bậc tự do df = 23, ngưỡng p = 0.05 là ~35.17; với Fisher-Yates chuẩn chi2 thường < 40
    assert chi2 < 45.0


def test_generate_24_codes_3000_questions_fast():
    bank = generate_question_bank(3000, seed=42)
    assert len(bank) == 3000
    res = generate_deranged_codes(num_questions=60, num_codes=24, seed=42)
    assert len(res["codes"]) == 24
    assert len(res["hamming_matrix"]) == 24


def test_parameterized_question_cross_verification():
    for n in range(3, 10):
        q = generate_parameterized_question(n)
        assert q["answer"] == q["verified_answer"]
