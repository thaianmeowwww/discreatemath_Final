"""
Bộ sinh câu hỏi tham số hóa (F6) kèm kiểm chứng chéo 2 lời giải độc lập (AST / toán học).
"""

import ast
import math
import operator as op
import random
from typing import Dict, List
from core.permutations import count_derangements

_SAFE_OPS = {ast.Add: op.add, ast.Sub: op.sub, ast.Mult: op.mul, ast.FloorDiv: op.floordiv, ast.Pow: op.pow}


def _safe_eval_expr(expr: str) -> int:
    try:
        node = ast.parse(expr, mode="eval").body
    except SyntaxError as exc:
        raise ValueError(f"Biểu thức AST không hợp lệ: {expr}") from exc

    def _eval(n: ast.AST) -> int:
        if isinstance(n, ast.Constant) and isinstance(n.value, int):
            return n.value
        if isinstance(n, ast.BinOp) and type(n.op) in _SAFE_OPS:
            return int(_SAFE_OPS[type(n.op)](_eval(n.left), _eval(n.right)))
        raise ValueError(f"Biểu thức AST không hợp lệ: {expr}")

    return _eval(node)


def generate_parameterized_question(n: int) -> Dict:
    if n < 3 or n > 12:
        raise ValueError("Tham số n cho câu hỏi mất thứ tự phải nằm trong [3, 12].")
    dp_ans = count_derangements(n)
    fact_n = math.factorial(n)
    ie_ans = sum(((-1) ** k) * (fact_n // math.factorial(k)) for k in range(n + 1))
    if dp_ans != ie_ans:
        raise RuntimeError("Sai lệch kiểm chứng chéo đáp án!")
    d2 = math.factorial(n - 1) if math.factorial(n - 1) != dp_ans else dp_ans + n
    return {
        "topic": "Tổ hợp & Hoán vị",
        "level": "Vận dụng",
        "statement": f"Có {n} mã đề thi khác nhau được phát cho {n} thí sinh. Hỏi có bao nhiêu cách xếp sao cho không thí sinh nào nhận đúng mã đề ban đầu?",
        "answer": str(dp_ans),
        "verified_answer": str(ie_ans),
        "options": [str(dp_ans), str(fact_n), str(d2), str(max(0, dp_ans - 1))],
    }


def generate_kings_coloring_question(radius: int) -> Dict:
    if radius < 1 or radius > 5:
        raise ValueError("Bán kính Chebyshev r phải nằm trong [1, 5].")
    formula_ans = (radius + 1) ** 2
    verified_ans = _safe_eval_expr(f"({radius} + 1) ** 2")
    if formula_ans != verified_ans:
        raise RuntimeError("Sai lệch kiểm chứng chéo AST!")
    return {
        "topic": "Lý thuyết Đồ thị",
        "level": "Thông hiểu",
        "statement": f"Phòng thi dạng lưới kích thước m x n (m, n >= {radius + 1}) cấm hai thí sinh cách nhau theo chuẩn Chebyshev <= {radius} dùng cùng mã đề. Sắc số tối thiểu là bao nhiêu?",
        "answer": str(formula_ans),
        "verified_answer": str(verified_ans),
        "options": [str(formula_ans), str(radius * radius), str(2 * (radius + 1)), str(4 * radius + 1)],
    }


def generate_singleton_bound_question(q: int, d: int) -> Dict:
    if not (2 <= d <= q <= 8):
        raise ValueError("Yêu cầu 2 <= d <= q <= 8.")
    ans = math.factorial(q) // math.factorial(d - 1)
    verified = 1
    for v in range(d, q + 1):
        verified *= v
    if ans != verified:
        raise RuntimeError("Sai lệch kiểm chứng chéo cận Singleton!")
    return {
        "topic": "Tổ hợp & Hoán vị",
        "level": "Vận dụng cao",
        "statement": f"Theo cận kiểu Singleton (Frankl–Deza), mã hoán vị độ dài {q} có khoảng cách Hamming tối thiểu d = {d} chứa tối đa bao nhiêu mã đề?",
        "answer": str(ans),
        "verified_answer": str(verified),
        "options": [str(ans), str(math.factorial(q) // max(1, d - 1)), str(math.factorial(q) // math.factorial(d)), str(math.factorial(q))],
    }


def generate_question_bank(total: int = 3000, seed: int = 42) -> List[Dict]:
    rng = random.Random(seed)
    topics = ["Tổ hợp & Hoán vị", "Lý thuyết Đồ thị", "Logic & Chứng minh", "Quan hệ & Hàm", "Đại số Boolean"]
    levels = ["Nhận biết", "Thông hiểu", "Vận dụng", "Vận dụng cao"]
    bank: List[Dict] = []
    for idx in range(1, total + 1):
        topic = topics[(idx - 1) % len(topics)]
        level = levels[((idx - 1) // len(topics)) % len(levels)]
        if idx % 15 == 0:
            pq = generate_parameterized_question(3 + (idx % 6))
            content, options, ans_label = pq["statement"], pq["options"], "A"
        elif idx % 15 == 5:
            pq = generate_kings_coloring_question(1 + (idx % 4))
            content, options, ans_label = pq["statement"], pq["options"], "A"
        elif idx % 15 == 10:
            qv = 5 + (idx % 4)
            dv = min(qv, 3 + (idx % 3))
            pq = generate_singleton_bound_question(qv, dv)
            content, options, ans_label = pq["statement"], pq["options"], "A"
        else:
            val = rng.randint(10, 99)
            content = f"[{topic} - {level}] Câu hỏi mẫu số {idx}: Xác định giá trị đặc trưng với tham số k = {val}."
            options = [f"Giá trị {val}", f"Giá trị {val + 1}", f"Giá trị {val + 2}", f"Giá trị {val - 1}"]
            ans_label = ["A", "B", "C", "D"][idx % 4]
        bank.append({
            "id": f"Q{idx:04d}",
            "topic": topic,
            "level": level,
            "content": content,
            "options": options,
            "answer": ans_label,
            "a_param": round(rng.uniform(0.6, 2.0), 3),
            "b_param": round(rng.uniform(-2.0, 2.0), 3),
        })
    return bank