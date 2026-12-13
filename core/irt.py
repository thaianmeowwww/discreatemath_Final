"""
Mô-đun ước lượng tham số câu hỏi & năng lực thí sinh theo mô hình 2PL-IRT (T6).
Tự cài đặt 100% bằng Python thuần (không dùng scipy/girth/mirt theo R1).
"""

import math
import random
from typing import Dict, List, Optional, Tuple


def logistic_2pl(theta: float, a: float, b: float) -> float:
    """Hàm đặc trưng câu hỏi ICC (2PL-IRT): P(u=1 | theta, a, b)."""
    z = max(-20.0, min(20.0, a * (theta - b)))
    return 1.0 / (1.0 + math.exp(-z))


def check_mle_existence(responses: List[int]) -> Dict[str, object]:
    """Kiểm tra điều kiện tồn tại nghiệm MLE hữu hạn cho năng lực theta (T6)."""
    if not responses:
        raise ValueError("Danh sách phản hồi không được rỗng.")
    total = sum(responses)
    q = len(responses)
    if total == q:
        return {"exists_finite_mle": False, "boundary": "all_correct", "fallback": "MAP_N(0,1)"}
    if total == 0:
        return {"exists_finite_mle": False, "boundary": "all_wrong", "fallback": "MAP_N(0,1)"}
    return {"exists_finite_mle": True, "boundary": None, "fallback": None}


def log_likelihood_derivatives(
    theta: float,
    responses: List[int],
    items: List[Tuple[float, float]],
) -> Tuple[float, float, float]:
    """Tính (l(theta), l'(theta), l''(theta)) của hàm log-hợp lý thuần túy (T6)."""
    ll, grad, hess = 0.0, 0.0, 0.0
    for u, (a, b) in zip(responses, items):
        p = max(1e-12, min(1.0 - 1e-12, logistic_2pl(theta, a, b)))
        ll += u * math.log(p) + (1 - u) * math.log(1.0 - p)
        grad += a * (u - p)
        hess -= (a * a) * p * (1.0 - p)
    return ll, grad, hess


def estimate_ability_mle(
    responses: List[int],
    items: List[Tuple[float, float]],
    max_iter: int = 30,
) -> float:
    """Ước lượng năng lực theta bằng Newton-Raphson + tìm kiếm theo tia Armijo (MAP N(0,1))."""
    if not responses or not items or len(responses) != len(items):
        raise ValueError("Danh sách phản hồi và tham số câu hỏi phải khác rỗng và cùng độ dài.")

    theta = 0.0
    for _ in range(max_iter):
        grad = -theta
        hess = -1.0
        for u, (a, b) in zip(responses, items):
            p = logistic_2pl(theta, a, b)
            grad += a * (u - p)
            hess -= (a * a) * p * (1.0 - p)
        if abs(hess) < 1e-12:
            break
        step = grad / hess
        alpha = 1.0
        cur_ll = -0.5 * theta * theta
        for u, (a, b) in zip(responses, items):
            pt = max(1e-12, min(1.0 - 1e-12, logistic_2pl(theta, a, b)))
            cur_ll += u * math.log(pt) + (1 - u) * math.log(1.0 - pt)
        while alpha > 1e-4:
            cand = theta - alpha * step
            cand_ll = -0.5 * cand * cand
            for u, (a, b) in zip(responses, items):
                pc = max(1e-12, min(1.0 - 1e-12, logistic_2pl(cand, a, b)))
                cand_ll += u * math.log(pc) + (1 - u) * math.log(1.0 - pc)
            if cand_ll >= cur_ll - 1e-4 * alpha * grad * step:
                break
            alpha *= 0.5
        theta -= alpha * step
        if abs(alpha * step) < 1e-5:
            break

    return round(max(-4.0, min(4.0, theta)), 4)


def _gauss_hermite_21_grid() -> Tuple[List[float], List[float]]:
    nodes = [-4.0 + 0.4 * k for k in range(21)]
    raw_weights = [math.exp(-0.5 * x * x) for x in nodes]
    total = sum(raw_weights)
    return nodes, [w / total for w in raw_weights]


def estimate_2pl_em(
    response_matrix: List[List[int]],
    max_iter: int = 20,
    tol: float = 1e-3,
) -> Dict:
    """Ước lượng đồng thời (a_i, b_i) bằng MML-EM (Bock & Aitkin, 1981) và theta_j bằng Newton-Raphson."""
    if not response_matrix or not response_matrix[0]:
        raise ValueError("Ma trận phản hồi U không được rỗng.")

    n_students = len(response_matrix)
    n_items = len(response_matrix[0])
    for row in response_matrix:
        if len(row) != n_items:
            raise ValueError("Tất cả thí sinh phải có cùng số lượng câu trả lời.")

    nodes, prior_w = _gauss_hermite_21_grid()
    log_prior = [math.log(max(w, 1e-15)) for w in prior_w]
    n_nodes = len(nodes)

    a_params = [1.0] * n_items
    b_params = []
    for i in range(n_items):
        p_i = sum(response_matrix[j][i] for j in range(n_students)) / n_students
        p_clamped = max(0.05, min(0.95, p_i))
        b_params.append(max(-3.0, min(3.0, -math.log(p_clamped / (1.0 - p_clamped)))))

    for _ in range(max_iter):
        r_ik = [[0.0] * n_nodes for _ in range(n_items)]
        n_k = [0.0] * n_nodes

        log_p_grid, log_q_grid = [], []
        for i in range(n_items):
            ai, bi = a_params[i], b_params[i]
            lp_row, lq_row = [], []
            for k in range(n_nodes):
                p = max(1e-12, min(1.0 - 1e-12, logistic_2pl(nodes[k], ai, bi)))
                lp_row.append(math.log(p))
                lq_row.append(math.log(1.0 - p))
            log_p_grid.append(lp_row)
            log_q_grid.append(lq_row)

        for j in range(n_students):
            row = response_matrix[j]
            log_post = list(log_prior)
            for i in range(n_items):
                src = log_p_grid[i] if row[i] == 1 else log_q_grid[i]
                for k in range(n_nodes):
                    log_post[k] += src[k]

            max_lp = max(log_post)
            exp_post = [math.exp(lp - max_lp) for lp in log_post]
            denom = sum(exp_post) or 1.0
            post = [v / denom for v in exp_post]

            for k in range(n_nodes):
                pk = post[k]
                n_k[k] += pk
                for i in range(n_items):
                    if row[i] == 1:
                        r_ik[i][k] += pk

        max_delta = 0.0
        for i in range(n_items):
            a, b = a_params[i], b_params[i]
            for _newton in range(8):
                ga = -0.1 * (a - 1.0)
                gb = -0.1 * b
                haa, hbb, hab = -0.1, -0.1, 0.0
                for k in range(n_nodes):
                    th = nodes[k]
                    nk = n_k[k]
                    if nk < 1e-12:
                        continue
                    rik = r_ik[i][k]
                    p = logistic_2pl(th, a, b)
                    w = p * (1.0 - p)
                    diff = rik - nk * p
                    ga += diff * (th - b)
                    gb += -diff * a
                    haa -= nk * w * (th - b) * (th - b)
                    hbb -= nk * w * a * a
                    hab += -diff + nk * w * a * (th - b)

                det = haa * hbb - hab * hab
                if abs(det) < 1e-12:
                    break
                da = (hbb * ga - hab * gb) / det
                db = (-hab * ga + haa * gb) / det
                a = max(0.1, min(3.5, a - 0.7 * da))
                b = max(-3.5, min(3.5, b - 0.7 * db))
                if abs(da) < 1e-4 and abs(db) < 1e-4:
                    break

            max_delta = max(max_delta, abs(a - a_params[i]), abs(b - b_params[i]))
            a_params[i], b_params[i] = a, b

        if max_delta < tol:
            break

    item_tuples = [(a_params[i], b_params[i]) for i in range(n_items)]
    thetas = [estimate_ability_mle(row, item_tuples) for row in response_matrix]

    tif_curve = []
    for step in range(-30, 31, 5):
        th = step / 10.0
        info = sum((a * a) * logistic_2pl(th, a, b) * (1.0 - logistic_2pl(th, a, b)) for a, b in item_tuples)
        tif_curve.append({"theta": th, "tif": round(info, 4)})

    items_out = [
        {"item_index": i + 1, "a": round(a_params[i], 4), "b": round(b_params[i], 4), "is_noisy": a_params[i] < 0.3}
        for i in range(n_items)
    ]

    return {
        "items": items_out,
        "thetas": thetas,
        "tif_curve": tif_curve,
        "noisy_item_indices": [it["item_index"] for it in items_out if it["is_noisy"]],
    }


def simulate_2pl_responses(
    num_students: int = 2000,
    items: Optional[List[Tuple[float, float]]] = None,
    seed: int = 42,
) -> Tuple[List[List[int]], List[float]]:
    """Sinh dữ liệu mô phỏng N(0,1) chuẩn bị cho kiểm chứng N4."""
    rng = random.Random(seed)
    if items is None:
        items = [(round(rng.uniform(0.6, 2.0), 3), round(rng.uniform(-2.0, 2.0), 3)) for _ in range(60)]
    true_thetas = [rng.gauss(0.0, 1.0) for _ in range(num_students)]
    matrix = [[1 if rng.random() < logistic_2pl(th, a, b) else 0 for a, b in items] for th in true_thetas]
    return matrix, true_thetas
