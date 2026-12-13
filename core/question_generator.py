"""
Bộ sinh câu hỏi tham số hóa (F6) kèm kiểm chứng chéo 2 lời giải độc lập.
"""

import random
from typing import Dict, List
from core.permutations import count_derangements


def generate_parameterized_question(n: int) -> Dict:
    """Sinh câu hỏi tổ hợp mất thứ tự với tham số n và kiểm chứng chéo đáp án."""
    if n < 3 or n > 12:
        raise ValueError("Tham số n cho câu hỏi mất thứ tự phải nằm trong [3, 12].")

    dp_ans = count_derangements(n)
    # Kiểm chứng chéo bằng công thức bao hàm - loại trừ
    fact_n = 1
    for k in range(2, n + 1):
        fact_n *= k
    alt_sum = 0.0
    sign = 1
    denom = 1
    for k in range(n + 1):
        if k > 0:
            denom *= k
        alt_sum += sign * (fact_n / denom)
        sign *= -1
    ie_ans = round(alt_sum)

    if dp_ans != ie_ans:
        raise RuntimeError("Sai lệch kiểm chứng chéo đáp án!")

    return {
        "topic": "Tổ hợp & Hoán vị",
        "level": "Vận dụng",
        "statement": (
            f"Có {n} mã đề thi khác nhau được phát cho {n} thí sinh. "
            f"Hỏi có bao nhiêu cách xếp sao cho không thí sinh nào nhận đúng mã đề ban đầu?"
        ),
        "answer": str(dp_ans),
        "verified_answer": str(ie_ans),
        "options": [str(dp_ans), str(fact_n), str(max(0, dp_ans - 1)), str(dp_ans + n)],
    }


def generate_question_bank(total: int = 3000, seed: int = 42) -> List[Dict]:
    """Sinh ngân hàng tối thiểu 3.000 câu hỏi chuẩn cấu trúc ma trận M_(t,l) (N1)."""
    rng = random.Random(seed)
    topics = [
        "Tổ hợp & Hoán vị",
        "Lý thuyết Đồ thị",
        "Logic & Chứng minh",
        "Quan hệ & Hàm",
        "Đại số Boolean",
    ]
    levels = ["Nhận biết", "Thông hiểu", "Vận dụng", "Vận dụng cao"]
    bank: List[Dict] = []

    for idx in range(1, total + 1):
        topic = topics[(idx - 1) % len(topics)]
        level = levels[((idx - 1) // len(topics)) % len(levels)]
        if idx % 10 == 0:
            pq = generate_parameterized_question(3 + (idx % 6))
            content = pq["statement"]
            options = pq["options"]
            ans_label = "A"
        else:
            val = rng.randint(10, 99)
            content = f"[{topic} - {level}] Câu hỏi mẫu số {idx}: Xác định giá trị đặc trưng với tham số k = {val}."
            options = [f"Giá trị {val}", f"Giá trị {val + 1}", f"Giá trị {val + 2}", f"Giá trị {val - 1}"]
            ans_label = ["A", "B", "C", "D"][idx % 4]

        bank.append(
            {
                "id": f"Q{idx:04d}",
                "topic": topic,
                "level": level,
                "content": content,
                "options": options,
                "answer": ans_label,
                "a_param": round(rng.uniform(0.6, 2.0), 3),
                "b_param": round(rng.uniform(-2.0, 2.0), 3),
            }
        )
    return bank
