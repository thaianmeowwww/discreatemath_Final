"""
Mô-đun ước lượng tham số câu hỏi & năng lực thí sinh theo mô hình 2PL-IRT (T6).
Tự cài đặt Newton và EM, dùng NumPy cho đại số ma trận.
"""

import math
import random

from typing import Dict, List, Optional, Tuple

import numpy as np


def logistic_2pl(theta: float, a: float, b: float) -> float:
    """Hàm đặc trưng câu hỏi ICC (2PL-IRT): P(u=1 | theta, a, b)."""
    z = a * (theta - b)
    odds = math.exp(-abs(z))
    return (1.0 if z >= 0 else odds) / (1.0 + odds)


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
        z = a * (theta - b)
        odds = math.exp(-abs(z))
        tail = odds / (1.0 + odds)
        p, complement = (1.0 - tail, tail) if z >= 0 else (tail, 1.0 - tail)
        margin = z if u else -z
        ll -= max(0.0, -margin) + math.log1p(odds)
        grad += a * (complement if u else -p)
        hess -= a * a * tail * (1.0 - tail)
    return ll, grad, hess


def estimate_ability_mle(
    responses: List[int],
    items: List[Tuple[float, float]],
    max_iter: int = 30,
    *,
    map_estimate: bool = False,
) -> float:
    """Use MLE for mixed responses, MAP for boundary cases or explicit MAP."""
    if not responses or len(responses) != len(items) or any(u not in (0, 1) for u in responses):
        raise ValueError("Phiếu phải là một dãy nhị phân cùng độ dài với đề.")
    if any(a <= 0 or not math.isfinite(a) or not math.isfinite(b) for a, b in items):
        raise ValueError("Tham số câu hỏi không hợp lệ.")
    prior = float(map_estimate or sum(responses) in (0, len(responses)))
    theta = 0.0
    for _ in range(max_iter):
        ll, grad, hess = log_likelihood_derivatives(theta, responses, items)
        grad -= prior * theta
        hess -= prior
        if abs(grad) < 1e-9:
            break
        step = max(-8.0, min(8.0, -grad / hess)) if hess < 0 else math.copysign(8.0, grad)
        while abs(step) > 1e-9:
            candidate = theta + step
            new_ll = log_likelihood_derivatives(candidate, responses, items)[0]
            if new_ll - prior * candidate**2 / 2 >= ll - prior * theta**2 / 2 + 1e-4 * grad * step:
                break
            step /= 2
        theta += step
        if abs(step) <= 1e-9:
            break
    return theta


def _gauss_hermite_21_grid() -> Tuple[List[float], List[float]]:
    """Convert Hermite's exp(-x²) measure to N(0,1)."""
    x, w = np.polynomial.hermite.hermgauss(21)
    return (x * math.sqrt(2)).tolist(), (w / math.sqrt(math.pi)).tolist()


def _item_newton(nodes, totals, correct, a, intercept):
    """Maximize the expected complete log likelihood in slope/intercept space."""
    x = nodes[:, None]
    for _ in range(15):
        z = x * a + intercept
        p = 1 / (1 + np.exp(-z))
        residual = correct - totals * p
        weight = totals * p * (1 - p)
        aa = (weight * x**2).sum(axis=0)
        ab = (weight * x).sum(axis=0)
        bb = weight.sum(axis=0)
        ga = (residual * x).sum(axis=0)
        gb = residual.sum(axis=0)
        det = np.maximum(aa * bb - ab**2, 1e-14)
        da = (ga * bb - gb * ab) / det
        db = (gb * aa - ga * ab) / det
        # Bound steps for nearly separated or constant response columns.
        scale = np.maximum(1.0, np.maximum(np.abs(da), np.abs(db)) / 2)
        next_a = np.clip(a + da / scale, 0.05, 8.0)
        next_b = np.clip(intercept + db / scale, -12.0, 12.0)
        change = max(np.max(abs(next_a - a)), np.max(abs(next_b - intercept)))
        a, intercept = next_a, next_b
        if change < 1e-9:
            break
    return a, intercept


def estimate_2pl_em(
    response_matrix: List[List[int]],
    max_iter: int = 250,
    tol: float = 1e-7,
    *,
    quadrature: str = "gh21",
) -> Dict:
    """MML-EM with 21 Gaussian nodes. Report MAP ability as in mirt::fscores."""
    if not response_matrix or not response_matrix[0] or max_iter < 1 or tol <= 0:
        raise ValueError("Ma trận rỗng hoặc cấu hình EM không hợp lệ.")
    if any(len(row) != len(response_matrix[0]) for row in response_matrix):
        raise ValueError("Phiếu phải có cùng số câu.")
    u = np.asarray(response_matrix, dtype=float)
    if not np.all((u == 0) | (u == 1)):
        raise ValueError("Ma trận chỉ nhận 0 hoặc 1.")

    if quadrature == "gh21":
        nodes_list, weights = _gauss_hermite_21_grid()
        nodes = np.array(nodes_list)
        log_prior = np.log(weights)
    elif quadrature == "normal61":
        nodes = np.linspace(-6, 6, 61)
        log_prior = -nodes**2 / 2
    else:
        raise ValueError("Lưới tích phân không hợp lệ.")
    a = np.ones(u.shape[1])
    means = np.clip(u.mean(axis=0), 0.01, 0.99)
    intercept = np.log(means / (1 - means))
    for iteration in range(1, max_iter + 1):
        z = nodes[:, None] * a + intercept
        log_posterior = u @ z.T + (log_prior - np.logaddexp(0, z).sum(axis=1))
        posterior = np.exp(log_posterior - log_posterior.max(axis=1, keepdims=True))
        posterior /= posterior.sum(axis=1, keepdims=True)
        totals = posterior.sum(axis=0)[:, None]
        next_a, next_intercept = _item_newton(nodes, totals, posterior.T @ u, a, intercept)
        delta = max(np.max(abs(next_a - a)), np.max(abs(next_intercept - intercept)))
        a, intercept = next_a, next_intercept
        if delta < tol:
            break

    b = -intercept / a
    # Independent posterior modes, batched over all students.
    theta = np.zeros(len(u))
    for _ in range(40):
        p = 1 / (1 + np.exp(-(theta[:, None] * a + intercept)))
        gradient = ((u - p) * a).sum(axis=1) - theta
        information = (p * (1 - p) * a**2).sum(axis=1) + 1
        shift = np.clip(gradient / information, -1, 1)
        theta += shift
        if np.max(abs(shift)) < 1e-9:
            break

    items = [
        {"item_index": i+1, "a": float(ai), "b": float(bi), "is_noisy": bool(ai < 0.3)}
        for i, (ai, bi) in enumerate(zip(a, b))
    ]
    curve = []
    for step in range(-6, 7):
        th = step / 2
        prob = 1 / (1 + np.exp(-(a * th + intercept)))
        curve.append({"theta": th, "tif": float((a**2 * prob * (1-prob)).sum())})
    return {
        "items": items, "thetas": theta.tolist(), "tif_curve": curve,
        "noisy_item_indices": [it["item_index"] for it in items if it["is_noisy"]],
        "iterations": iteration, "converged": bool(delta < tol), "ability_method": "MAP",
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
