import random
from typing import List, Tuple, Dict

def count_derangements(q: int) -> int:
    """Tính số hoán vị mất thứ tự D_q bằng quy hoạch động O(q)."""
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

def fisher_yates_shuffle(items: List[int], seed: int | None = None) -> List[int]:
    """Thuật toán tráo ngẫu nhiên đều Fisher-Yates (T2a)."""
    rng = random.Random(seed)
    arr = list(items)
    for i in range(len(arr) - 1, 0, -1):
        j = rng.randint(0, i)
        arr[i], arr[j] = arr[j], arr[i]
    return arr

def generate_deranged_codes(num_questions: int, num_codes: int, seed: int = 42) -> Dict:
    """
    Sinh k mã đề đôi một mất thứ tự (khoảng cách Hamming d = q)
    sử dụng dịch vòng trên hoán vị cơ sở (Hình vuông Latin).
    """
    if num_questions < 2:
        raise ValueError("Số câu hỏi mỗi đề phải từ 2 trở lên.")
    if not (1 <= num_codes <= num_questions):
        raise ValueError(f"Số mã đề k phải nằm trong đoạn [1, {num_questions}].")

    base = fisher_yates_shuffle(list(range(1, num_questions + 1)), seed=seed)
    step = max(1, num_questions // num_codes)
    codes = []

    for r in range(num_codes):
        # Đảm bảo bước dịch không trùng bội số của num_questions
        shift = (r * step) % num_questions
        if r > 0 and shift == 0:
            shift = r % num_questions
        order = [base[(c + shift) % num_questions] for c in range(num_questions)]
        codes.append({"code_id": f"MÃ {101 + r}", "order": order})

    # Tính ma trận khoảng cách Hamming
    hamming_matrix = []
    for c1 in codes:
        row = []
        for c2 in codes:
            dist = sum(1 for a, b in zip(c1["order"], c2["order"]) if a != b)
            row.append(dist)
        hamming_matrix.append(row)

    return {
        "num_questions": num_questions,
        "num_codes": num_codes,
        "derangement_space": str(count_derangements(num_questions)),
        "codes": codes,
        "hamming_matrix": hamming_matrix,
    }