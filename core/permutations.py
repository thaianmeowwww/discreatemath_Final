import math
import random
from typing import Dict, List, Optional


def count_derangements(q: int) -> int:
    """Tính số mất thứ tự D_q bằng quy hoạch động O(q)."""
    if q < 0:
        raise ValueError("Số câu hỏi q phải không âm.")
    if q == 0:
        return 1
    if q == 1:
        return 0
    d0, d1 = 1, 0
    for i in range(2, q + 1):
        d0, d1 = d1, (i - 1) * (d0 + d1)
    return d1


def fisher_yates_shuffle(items: List[int], seed: Optional[int] = None) -> List[int]:
    """Sinh hoán vị đều bằng thuật toán Fisher–Yates (O(n))."""
    rng = random.Random(seed)
    arr = list(items)
    for i in range(len(arr) - 1, 0, -1):
        j = rng.randint(0, i)
        arr[i], arr[j] = arr[j], arr[i]
    return arr


def martinez_derangement(items: List[int], seed: Optional[int] = None) -> List[int]:
    """
    Thuật toán Martínez–Panholzer–Prodinger (2008) sinh mất thứ tự ngẫu nhiên đều
    không dùng loại bỏ (non-rejection, O(n) thời gian kỳ vọng).
    Đảm bảo đầu ra không có điểm bất động (out[i] != items[i] với mọi i).
    """
    n = len(items)
    if n < 2:
        raise ValueError("Cần ít nhất 2 phần tử để sinh mất thứ tự.")

    # Bảng D_0..D_n
    D = [0] * (n + 1)
    D[0] = 1
    D[1] = 0
    for k in range(2, n + 1):
        D[k] = (k - 1) * (D[k - 1] + D[k - 2])

    rng = random.Random(seed)
    arr = list(items)
    mark = [False] * n
    i = n - 1
    u = n

    while u >= 2:
        if not mark[i]:
            # Chọn ngẫu nhiên một chỉ số chưa đánh dấu j < i (có thể chọn trong u-1 phần tử chưa đánh dấu khác i)
            unmarked = [idx for idx in range(n) if not mark[idx] and idx != i]
            j = unmarked[rng.randrange(len(unmarked))]
            arr[i], arr[j] = arr[j], arr[i]
            # Xác suất đóng chu trình 2 phần tử (i, j) là (u - 1) * D[u - 2] / D[u]
            p = ((u - 1) * D[u - 2]) / D[u]
            if rng.random() < p:
                mark[j] = True
                u -= 1
            u -= 1
        mark[i] = True
        i -= 1

    return arr


def hamming_distance(a: List[int], b: List[int]) -> int:
    """Khoảng cách Hamming d_H(a, b) = |{i : a[i] != b[i]}|."""
    if len(a) != len(b):
        raise ValueError("Hai hoán vị phải có cùng độ dài.")
    return sum(1 for x, y in zip(a, b) if x != y)


def hamming_ball_size(q: int, radius: int) -> int:
    """Kích thước quả cầu Hamming B(q, r) trong không gian hoán vị S_q."""
    if radius < 0:
        return 0
    r = min(radius, q)
    total = 0
    for k in range(r + 1):
        total += math.comb(q, k) * count_derangements(k)
    return total


def gilbert_varshamov_bound(q: int, d: int) -> int:
    """Cận dưới Gilbert–Varshamov cho mã hoán vị độ dài q, khoảng cách tối thiểu d."""
    if d <= 1:
        return math.factorial(q)
    if d > q:
        return 1
    ball = hamming_ball_size(q, d - 1)
    return max(1, math.ceil(math.factorial(q) / max(1, ball)))


def singleton_bound(q: int, d: int) -> int:
    """Cận trên kiểu Singleton (Deza–Vanstone) cho mã hoán vị: |C| <= q! / (d - 1)!."""
    if d <= 1:
        return math.factorial(q)
    if d > q:
        return 1
    return math.factorial(q) // math.factorial(d - 1)


def generate_permutation_code(
    num_questions: int,
    num_codes: int,
    min_distance: Optional[int] = None,
    seed: int = 42,
    max_attempts: int = 4000,
) -> Dict:
    """
    Sinh tập k mã đề có khoảng cách Hamming từng cặp >= min_distance
    bằng thuật toán tham lam ngẫu nhiên hóa (kết hợp khởi tạo dịch vòng Hình vuông Latin).
    """
    if num_questions < 2:
        raise ValueError("Số câu hỏi mỗi đề phải từ 2 trở lên.")
    if num_codes < 1:
        raise ValueError("Số mã đề k phải >= 1.")

    target_d = num_questions if min_distance is None else min(num_questions, max(1, min_distance))

    # Nếu k <= q và target_d == q, Hình vuông Latin dịch vòng cho đúng k mã tối ưu tuyệt đối d_min = q
    if num_codes <= num_questions and target_d == num_questions:
        return generate_deranged_codes(num_questions=num_questions, num_codes=num_codes, seed=seed)

    rng = random.Random(seed)
    base = list(range(1, num_questions + 1))
    selected: List[List[int]] = [fisher_yates_shuffle(base, seed=seed)]

    attempts = 0
    while len(selected) < num_codes and attempts < max_attempts:
        attempts += 1
        cand = fisher_yates_shuffle(base, seed=rng.randint(0, 10**9))
        if all(hamming_distance(cand, prev) >= target_d for prev in selected):
            selected.append(cand)

    codes = [{"code_id": f"MÃ {101 + idx}", "order": order} for idx, order in enumerate(selected)]
    hamming_matrix = [
        [hamming_distance(c1["order"], c2["order"]) for c2 in codes]
        for c1 in codes
    ]
    pairwise_dists = [
        hamming_matrix[i][j]
        for i in range(len(codes))
        for j in range(i + 1, len(codes))
    ]
    actual_d_min = min(pairwise_dists) if pairwise_dists else num_questions

    return {
        "num_questions": num_questions,
        "num_codes": len(codes),
        "requested_codes": num_codes,
        "target_min_distance": target_d,
        "min_distance": actual_d_min,
        "derangement_space": str(count_derangements(num_questions)),
        "gv_bound": gilbert_varshamov_bound(num_questions, target_d),
        "singleton_bound": singleton_bound(num_questions, target_d),
        "codes": codes,
        "hamming_matrix": hamming_matrix,
    }


def generate_deranged_codes(
    num_questions: int,
    num_codes: int,
    seed: int = 42,
    min_distance: Optional[int] = None,
) -> Dict:
    if num_questions < 2:
        raise ValueError("Số câu hỏi mỗi đề phải từ 2 trở lên.")
    if min_distance is not None and min_distance < num_questions and num_codes > num_questions:
        return generate_permutation_code(
            num_questions=num_questions,
            num_codes=num_codes,
            min_distance=min_distance,
            seed=seed,
        )
    if not (1 <= num_codes <= num_questions):
        raise ValueError(f"Số mã đề k phải nằm trong đoạn [1, {num_questions}].")

    base = fisher_yates_shuffle(list(range(1, num_questions + 1)), seed=seed)
    step = max(1, num_questions // num_codes)
    codes = []

    for r in range(num_codes):
        shift = (r * step) % num_questions
        if r > 0 and shift == 0:
            shift = r % num_questions
        order = [base[(c + shift) % num_questions] for c in range(num_questions)]
        codes.append({"code_id": f"MÃ {101 + r}", "order": order})

    hamming_matrix = [
        [hamming_distance(c1["order"], c2["order"]) for c2 in codes]
        for c1 in codes
    ]

    return {
        "num_questions": num_questions,
        "num_codes": num_codes,
        "min_distance": num_questions if num_codes > 1 else num_questions,
        "derangement_space": str(count_derangements(num_questions)),
        "codes": codes,
        "hamming_matrix": hamming_matrix,
    }
