"""
Mô-đun phát hiện sao chép bài (Hướng mở rộng 2 - Wollack, 1997):
- Bộ lọc kép theo số câu trùng đáp án sai trên Đồ thị vua.
- Chỉ số thống kê omega (Wollack, 1997) dựa trên IRT 2PL + hiệu chỉnh đa kiểm định Bonferroni/BH.
"""

import math
import random
from typing import Dict, List, Tuple
from core.irt import logistic_2pl


def _normal_sf(z: float) -> float:
    return 0.5 * math.erfc(z / math.sqrt(2.0))


def detect_collusion_pairs(
    students: List[Dict],
    z_threshold: float = 3.0,
    max_chebyshev_dist: int = 2,
) -> List[Dict]:
    flagged: List[Dict] = []
    n = len(students)
    for i in range(n):
        for j in range(i + 1, n):
            s1, s2 = students[i], students[j]
            dist = max(abs(s1["r"] - s2["r"]), abs(s1["c"] - s2["c"]))
            if dist > max_chebyshev_dist:
                continue
            ans1, ans2, key = s1["answers"], s2["answers"], s1["key"]
            q = len(key)
            if q == 0:
                continue
            if not len(ans1) == len(ans2) == len(s2["key"]) == q:
                raise ValueError("Độ dài phiếu và khóa đáp án không khớp.")
            q = sum(bool(a and b) for a, b in zip(ans1, ans2))
            if not q:
                continue
            wrong_matches = sum(
                1 for a, b, k1, k2 in zip(ans1, ans2, key, s2["key"])
                if a and a == b and a != k1 and b != k2
            )
            expected = q * (1.0 / 9.0)
            std = math.sqrt(q * (1.0 / 9.0) * (8.0 / 9.0))
            z_score = (wrong_matches - expected) / std
            if z_score > z_threshold:
                flagged.append({
                    "student_1": s1["id"],
                    "student_2": s2["id"],
                    "chebyshev_dist": dist,
                    "wrong_matches": wrong_matches,
                    "z_score": round(z_score, 4),
                    "status": "NGHI_VAN_SAO_CHEP",
                })
    return flagged


def compute_wollack_omega_irt(
    answers_copier: List[str],
    answers_source: List[str],
    key: List[str],
    theta_copier: float,
    items: List[Tuple[float, float]],
    num_options: int = 4,
) -> Dict[str, float]:
    q = len(key)
    if q == 0 or len(answers_copier) != q or len(answers_source) != q or len(items) != q:
        raise ValueError("Độ dài answers, key và items phải bằng nhau và > 0.")
    if not 2 <= num_options <= 26 or not math.isfinite(theta_copier):
        raise ValueError("Số phương án phải từ 2 trở lên và theta phải hữu hạn.")
    valid_answers = set("ABCDEFGHIJKLMNOPQRSTUVWXYZ"[:num_options])
    if any(answer not in valid_answers for answer in (*answers_copier, *answers_source, *key)):
        raise ValueError("Phiếu và khóa chứa đáp án ngoài miền phương án.")
    if any(a <= 0 or not math.isfinite(a) or not math.isfinite(b) for a, b in items):
        raise ValueError("Tham số IRT không hợp lệ.")

    h_uv, e_uv, var_uv = 0, 0.0, 0.0
    distractors = max(1, num_options - 1)
    for u_ans, v_ans, k_ans, (a, b) in zip(answers_copier, answers_source, key, items):
        if u_ans == v_ans:
            h_uv += 1
        p_correct = logistic_2pl(theta_copier, a, b)
        p_match = p_correct if v_ans == k_ans else (1.0 - p_correct) / distractors
        p_match = max(1e-9, min(1.0 - 1e-9, p_match))
        e_uv += p_match
        var_uv += p_match * (1.0 - p_match)

    sigma_uv = math.sqrt(max(var_uv, 1e-9))
    omega = (h_uv - e_uv) / sigma_uv
    return {
        "matches": float(h_uv),
        "expected_matches": round(e_uv, 4),
        "std_matches": round(sigma_uv, 4),
        "omega": round(omega, 4),
        "p_value": _normal_sf(omega),
    }


def detect_collusion_wollack_irt(
    students: List[Dict],
    items: List[Tuple[float, float]],
    alpha: float = 0.01,
    max_chebyshev_dist: int = 1,
    correction: str = "bonferroni",
) -> Dict:
    if not 0.0 < alpha < 1.0:
        raise ValueError("alpha phải nằm giữa 0 và 1.")
    if max_chebyshev_dist < 0:
        raise ValueError("Khoảng cách Chebyshev không được âm.")
    if correction not in {"bonferroni", "bh"}:
        raise ValueError("correction chỉ nhận 'bonferroni' hoặc 'bh'.")

    tests: List[Dict] = []
    n = len(students)
    for i in range(n):
        for j in range(i + 1, n):
            s1, s2 = students[i], students[j]
            dist = max(abs(s1["r"] - s2["r"]), abs(s1["c"] - s2["c"]))
            if dist > max_chebyshev_dist:
                continue
            stat_12 = compute_wollack_omega_irt(s1["answers"], s2["answers"], s1["key"], float(s1.get("theta", 0.0)), items)
            stat_21 = compute_wollack_omega_irt(s2["answers"], s1["answers"], s2["key"], float(s2.get("theta", 0.0)), items)
            best, direction = (
                (stat_12, "student_1_copier")
                if stat_12["omega"] >= stat_21["omega"]
                else (stat_21, "student_2_copier")
            )
            tests.append({
                "student_1": s1["id"],
                "student_2": s2["id"],
                "chebyshev_dist": dist,
                "matches": int(best["matches"]),
                "expected_matches": best["expected_matches"],
                "omega": best["omega"],
                # We test both possible copier/source directions and report
                # the stronger one. Bonferroni over the two directions keeps
                # the pair-level p-value valid after this selection.
                "direction": direction,
                "p_value": min(1.0, 2.0 * min(stat_12["p_value"], stat_21["p_value"])),
            })

    m_edges = len(tests)
    if m_edges == 0:
        return {"tested_edges": 0, "alpha": alpha, "correction": correction, "flagged": []}

    flagged: List[Dict] = []
    if correction == "bh":
        indexed = sorted(enumerate(tests), key=lambda x: x[1]["p_value"])
        adjusted = [1.0] * m_edges
        running_q = 1.0
        for rank in range(m_edges, 0, -1):
            original_idx, item = indexed[rank - 1]
            running_q = min(running_q, item["p_value"] * m_edges / rank)
            adjusted[original_idx] = min(1.0, running_q)
        for item, p_adjusted in zip(tests, adjusted):
            if p_adjusted <= alpha:
                entry = dict(item)
                entry["p_adjusted"] = p_adjusted
                entry["status"] = "NGHI_VAN_SAO_CHEP"
                flagged.append(entry)
    else:
        for item in tests:
            p_adj = min(1.0, item["p_value"] * m_edges)
            if p_adj <= alpha:
                entry = dict(item)
                entry["p_adjusted"] = p_adj
                entry["status"] = "NGHI_VAN_SAO_CHEP"
                flagged.append(entry)

    return {"tested_edges": m_edges, "alpha": alpha, "correction": correction, "flagged": flagged}


def evaluate_false_positive_rate(
    rows: int = 5,
    cols: int = 6,
    num_items: int = 40,
    alpha: float = 0.01,
    trials: int = 30,
    seed: int = 42,
) -> Dict:
    if rows < 0 or cols < 0 or num_items < 0 or trials < 0:
        raise ValueError("Số hàng, cột, câu hỏi và lần mô phỏng không được âm.")
    if not 0.0 < alpha < 1.0:
        raise ValueError("alpha phải nằm giữa 0 và 1.")
    if rows == 0 or cols == 0 or num_items == 0 or trials == 0:
        return {
            "trials": trials,
            "room_shape": f"{rows}x{cols}",
            "num_items": num_items,
            "alpha": alpha,
            "total_edges_tested": 0,
            "total_false_positives": 0,
            "false_positive_rooms": 0,
            "edge_fpr": 0.0,
            "family_wise_error_rate": 0.0,
        }

    rng = random.Random(seed)
    items = [(round(rng.uniform(0.7, 1.8), 3), round(rng.uniform(-1.5, 1.5), 3)) for _ in range(num_items)]
    key = [rng.choice(["A", "B", "C", "D"]) for _ in range(num_items)]
    options = ["A", "B", "C", "D"]
    total_edges, total_false_flags, rooms_with_any_flag = 0, 0, 0

    for _ in range(trials):
        students = []
        idx = 0
        for r in range(rows):
            for c in range(cols):
                idx += 1
                theta = rng.gauss(0.0, 1.0)
                answers = [
                    k_ans if rng.random() < logistic_2pl(theta, a, b) else rng.choice([o for o in options if o != k_ans])
                    for k_ans, (a, b) in zip(key, items)
                ]
                students.append({"id": f"SV{idx:03d}", "r": r, "c": c, "theta": theta, "answers": answers, "key": key})
        res = detect_collusion_wollack_irt(students, items, alpha=alpha, max_chebyshev_dist=1, correction="bonferroni")
        total_edges += res["tested_edges"]
        n_flags = len(res["flagged"])
        total_false_flags += n_flags
        if n_flags > 0:
            rooms_with_any_flag += 1

    return {
        "trials": trials,
        "room_shape": f"{rows}x{cols}",
        "num_items": num_items,
        "alpha": alpha,
        "total_edges_tested": total_edges,
        "total_false_positives": total_false_flags,
        "false_positive_rooms": rooms_with_any_flag,
        "edge_fpr": round(total_false_flags / max(1, total_edges), 6),
        "family_wise_error_rate": round(rooms_with_any_flag / max(1, trials), 4),
    }
