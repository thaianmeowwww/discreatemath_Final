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


def _four_distinct_options(answer: int, distractors: List[int]) -> List[str]:
    """Return four distinct non-negative choices with the correct answer first."""
    values = [answer]
    for value in distractors:
        if value >= 0 and value not in values:
            values.append(value)
        if len(values) == 4:
            break
    offset = 1
    while len(values) < 4:
        for value in (answer + offset, max(0, answer - offset)):
            if value not in values:
                values.append(value)
                if len(values) == 4:
                    break
        offset += 1
    return [str(value) for value in values]


def generate_parameterized_question(n: int) -> Dict:
    if not isinstance(n, int) or n < 3 or n > 12:
        raise ValueError("Tham số n cho câu hỏi mất thứ tự phải nằm trong [3, 12].")
    dp_ans = count_derangements(n)
    fact_n = math.factorial(n)
    ie_ans = sum(((-1) ** k) * (fact_n // math.factorial(k)) for k in range(n + 1))
    if dp_ans != ie_ans:
        raise RuntimeError("Sai lệch kiểm chứng chéo đáp án!")
    d2 = math.factorial(n - 1)
    return {
        "topic": "Tổ hợp & Hoán vị",
        "level": "Vận dụng",
        "statement": f"Có {n} mã đề thi khác nhau được phát cho {n} thí sinh. Hỏi có bao nhiêu cách xếp sao cho không thí sinh nào nhận đúng mã đề ban đầu?",
        "answer": str(dp_ans),
        "verified_answer": str(ie_ans),
        "options": _four_distinct_options(
            dp_ans, [fact_n, d2, max(0, dp_ans - 1), dp_ans + n]
        ),
    }


def _unique_choices(answer: int, *distractors: int) -> list[str]:
    values = dict.fromkeys([answer, *distractors, answer + 1, answer + 2, answer + 3])
    return [str(v) for v in list(values)[:4]]


def generate_kings_coloring_question(radius: int) -> Dict:
    if radius < 1 or radius > 5:
        raise ValueError("Bán kính Chebyshev r phải nằm trong [1, 5].")
    formula_ans = _safe_eval_expr(f"({radius} + 1) ** 2")
    # Every pair of seats in this block conflicts, so each seat needs a distinct color.
    verified_ans = len({(r, c) for r in range(radius + 1) for c in range(radius + 1)})
    if formula_ans != verified_ans:
        raise RuntimeError("Sai lệch kiểm chứng chéo bằng clique!")
    return {
        "topic": "Lý thuyết Đồ thị",
        "level": "Thông hiểu",
        "statement": f"Phòng thi dạng lưới kích thước m x n (m, n >= {radius + 1}) cấm hai thí sinh cách nhau theo chuẩn Chebyshev <= {radius} dùng cùng mã đề. Sắc số tối thiểu là bao nhiêu?",
        "answer": str(formula_ans),
        "verified_answer": str(verified_ans),
        "options": _unique_choices(formula_ans, radius**2, 2*(radius+1), 4*radius+1),
    }


def generate_singleton_bound_question(q: int, d: int) -> Dict:
    if not (2 <= d <= q <= 12):
        raise ValueError("Yêu cầu 2 <= d <= q <= 12.")
    ans = math.factorial(q) // math.factorial(d - 1)
    verified = 1
    for v in range(d, q + 1):
        verified *= v
    if ans != verified:
        raise RuntimeError("Sai lệch kiểm chứng chéo cận Singleton!")
    return {
        "topic": "Tổ hợp & Hoán vị",
        "level": "Vận dụng cao",
        "statement": f"Cận trên kiểu Singleton (Frankl–Deza) cho số mã hoán vị độ dài {q} với khoảng cách Hamming tối thiểu d = {d} là bao nhiêu?",
        "answer": str(ans),
        "verified_answer": str(verified),
        "options": _four_distinct_options(
            ans,
            [
                math.factorial(q) // max(1, d - 1),
                math.factorial(q) // math.factorial(d),
                math.factorial(q),
            ],
        ),
    }


def _template(topic: int, level: int, n: int) -> tuple[str, int]:
    """Synthetic discrete-math tasks. The four levels vary the operation."""
    k = level + 2
    if topic == 0:
        return f"Có bao nhiêu cách chọn {k} phần tử từ tập có {n} phần tử?", math.comb(n, k)
    if topic == 1:
        return (
            f"Đồ thị đầy đủ có {n} đỉnh. Sau khi xóa {k} đỉnh, đồ thị còn bao nhiêu cạnh?",
            math.comb(n-k, 2),
        )
    if topic == 2:
        return (
            f"Có bao nhiêu số nguyên x từ 1 đến {n} thỏa mệnh đề x chia hết cho {k} hoặc {k+1}?",
            n//k + n//(k+1) - n//(k*(k+1)),
        )
    if topic == 3:
        return (
            f"Có bao nhiêu đơn ánh từ một tập {k} phần tử vào một tập {n} phần tử?",
            math.perm(n, k),
        )
    return (
        f"Xét {n} biến Boolean. Có bao nhiêu bộ giá trị mà đúng {k} biến nhận giá trị 1?",
        math.comb(n, k),
    )


def generate_question_bank(total: int = 3000, seed: int = 42) -> List[Dict]:
    rng = random.Random(seed)
    topics = ["Tổ hợp & Hoán vị", "Lý thuyết Đồ thị", "Logic & Chứng minh", "Quan hệ & Hàm", "Đại số Boolean"]
    levels = ["Nhận biết", "Thông hiểu", "Vận dụng", "Vận dụng cao"]
    bank: List[Dict] = []
    for i in range(total):
        topic = i % len(topics)
        level = (i // len(topics)) % len(levels)
        content, answer = _template(topic, level, 10 + i // (len(topics) * len(levels)))
        options = [str(answer + delta) for delta in (0, 1, -1, 2)]
        rng.shuffle(options)
        bank.append({
            "id": f"Q{i+1:04d}", "topic": topics[topic], "level": levels[level],
            "content": content, "options": options, "answer": "ABCD"[options.index(str(answer))],
            "a_param": round(rng.uniform(0.6, 2.0), 3),
            "b_param": round(rng.uniform(-2.0, 2.0), 3),
        })
    return bank
