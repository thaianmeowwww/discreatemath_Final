import math
import random
from typing import Dict, List, Optional, Tuple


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


def rejection_derangement(items: List[int], seed: Optional[int] = None) -> Tuple[List[int], int]:
    """
    Sinh mất thứ tự ngẫu nhiên đều bằng lấy mẫu loại bỏ (T2).
    Trả về (hoán_vị_mất_thứ_tự, số_lần_thử). Kỳ vọng E[X] = q! / D_q -> e.
    """
    n = len(items)
    if n < 2:
        raise ValueError("Cần ít nhất 2 phần tử để sinh mất thứ tự.")
    rng = random.Random(seed)
    attempts = 0
    while True:
        attempts += 1
        arr = list(items)
        for i in range(n - 1, 0, -1):
            j = rng.randint(0, i)
            arr[i], arr[j] = arr[j], arr[i]
        if all(arr[idx] != items[idx] for idx in range(n)):
            return arr, attempts


def martinez_derangement(items: List[int], seed: Optional[int] = None) -> List[int]:
    """
    Thuật toán Martínez–Panholzer–Prodinger (2008) sinh mất thứ tự ngẫu nhiên đều
    không dùng lấy mẫu loại bỏ. Thuật toán thực hiện O(n) bước số học; các phép
    chọn ngẫu nhiên dùng số nguyên chính xác để tránh tràn khi n lớn.
    """
    n = len(items)
    if n < 2:
        raise ValueError("Cần ít nhất 2 phần tử để sinh mất thứ tự.")

    D = [0] * (n + 1)
    D[0], D[1] = 1, 0
    for k in range(2, n + 1):
        D[k] = (k - 1) * (D[k - 1] + D[k - 2])

    rng = random.Random(seed)
    arr = list(items)
    # Swap-delete keeps the list of available partners dense.
    active = list(range(n))
    while len(active) >= 2:
        u = len(active)
        i = active.pop()
        pos = rng.randrange(u - 1)
        j = active[pos]
        arr[i], arr[j] = arr[j], arr[i]
        # Keep the Bernoulli comparison exact; these counts grow beyond the
        # range where float conversion is safe.
        if rng.randrange(D[u]) < (u - 1) * D[u - 2]:
            active[pos] = active[-1]
            active.pop()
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
    return sum(math.comb(q, k) * count_derangements(k) for k in range(r + 1))


def gilbert_varshamov_bound(q: int, d: int) -> int:
    """Cận dưới Gilbert–Varshamov cho mã hoán vị độ dài q, khoảng cách tối thiểu d."""
    if d <= 1:
        return math.factorial(q)
    if d > q:
        return 1
    ball = hamming_ball_size(q, d - 1)
    return max(1, (math.factorial(q) + ball - 1) // ball)


def singleton_bound(q: int, d: int) -> int:
    """Cận trên kiểu Singleton (Frankl–Deza, 1977): |C| <= q! / (d - 1)!."""
    if d <= 1:
        return math.factorial(q)
    if d > q:
        return 1
    return math.factorial(q) // math.factorial(d - 1)


def latin_square_codes(num_questions: int, num_codes: int, seed: int = 42) -> List[List[int]]:
    """Sinh k <= q mã đề đôi một mất thứ tự (d_H = q) bằng Hình vuông Latin dịch vòng (T3)."""
    if num_questions < 2:
        raise ValueError("Số câu hỏi mỗi đề phải từ 2 trở lên.")
    if not (1 <= num_codes <= num_questions):
        raise ValueError(f"Số mã đề k phải nằm trong đoạn [1, {num_questions}].")
    rng = random.Random(seed)
    base = fisher_yates_shuffle(list(range(1, num_questions + 1)), seed=seed)
    shifts = rng.sample(range(num_questions), num_codes)
    return [[base[(c + s) % num_questions] for c in range(num_questions)] for s in shifts]


def generate_permutation_code(
    num_questions: int,
    num_codes: int,
    min_distance: Optional[int] = None,
    seed: int = 42,
    max_attempts: int = 4000,
) -> Dict:
    """Sinh tập k mã đề có khoảng cách Hamming từng cặp >= min_distance (tham lam ngẫu nhiên hóa)."""
    if num_questions < 2:
        raise ValueError("Số câu hỏi mỗi đề phải từ 2 trở lên.")
    if num_codes < 1:
        raise ValueError("Số mã đề k phải >= 1.")

    target_d = num_questions if min_distance is None else min_distance
    if not 1 <= target_d <= num_questions:
        raise ValueError("Khoảng cách phải thuộc [1, q].")

    if num_codes <= num_questions and target_d == num_questions:
        res = generate_deranged_codes(num_questions=num_questions, num_codes=num_codes, seed=seed)
        res["requested_codes"] = num_codes
        res["target_min_distance"] = target_d
        res["gv_bound"] = gilbert_varshamov_bound(num_questions, target_d)
        res["singleton_bound"] = singleton_bound(num_questions, target_d)
        return res

    rng = random.Random(seed)
    base = list(range(1, num_questions + 1))
    selected: List[List[int]] = [fisher_yates_shuffle(base, seed=seed)]

    attempts = 0
    max_allowed_matches = num_questions - target_d
    while len(selected) < num_codes and attempts < max_attempts:
        attempts += 1
        cand = list(base)
        for i in range(num_questions - 1, 0, -1):
            j = rng.randint(0, i)
            cand[i], cand[j] = cand[j], cand[i]
        ok = True
        for prev in selected:
            matches = 0
            for x, y in zip(cand, prev):
                if x == y:
                    matches += 1
                    if matches > max_allowed_matches:
                        ok = False
                        break
            if not ok:
                break
        if ok:
            selected.append(cand)

    codes: List[Dict] = [{"code_id": f"MÃ {101 + idx}", "order": order} for idx, order in enumerate(selected)]
    k_len = len(codes)
    hamming_matrix = [[0] * k_len for _ in range(k_len)]
    pairwise_dists = []
    for i in range(k_len):
        for j in range(i + 1, k_len):
            d_ij = hamming_distance(codes[i]["order"], codes[j]["order"])
            hamming_matrix[i][j] = d_ij
            hamming_matrix[j][i] = d_ij
            pairwise_dists.append(d_ij)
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
    distance = num_questions if min_distance is None else min_distance
    if not 1 <= distance <= num_questions or num_codes > singleton_bound(num_questions, distance):
        raise ValueError("Khoảng cách hoặc số mã đề vượt giới hạn toán học.")
    if num_codes > num_questions:
        result = generate_permutation_code(
            num_questions=num_questions,
            num_codes=num_codes,
            min_distance=min_distance,
            seed=seed,
        )
        if result["num_codes"] != num_codes:
            raise ValueError("Chưa tìm đủ mã đề thỏa khoảng cách yêu cầu.")
        return result
    if not (1 <= num_codes <= num_questions):
        raise ValueError(f"Số mã đề k phải nằm trong đoạn [1, {num_questions}].")

    orders = latin_square_codes(num_questions=num_questions, num_codes=num_codes, seed=seed)
    codes: List[Dict] = [{"code_id": f"MÃ {101 + r}", "order": order} for r, order in enumerate(orders)]

    hamming_matrix = [[0] * num_codes for _ in range(num_codes)]
    for i in range(num_codes):
        for j in range(i + 1, num_codes):
            d_ij = hamming_distance(codes[i]["order"], codes[j]["order"])
            hamming_matrix[i][j] = d_ij
            hamming_matrix[j][i] = d_ij

    return {
        "num_questions": num_questions,
        "num_codes": num_codes,
        "min_distance": num_questions,
        "derangement_space": str(count_derangements(num_questions)),
        "codes": codes,
        "hamming_matrix": hamming_matrix,
    }
