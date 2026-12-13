"""
Mô-đun ước lượng tham số câu hỏi & năng lực thí sinh theo mô hình 2PL-IRT.
Tự cài đặt 100% bằng Python thuần (không dùng scipy/girth/mirt theo R1).
"""

import math
import random
from typing import Dict, List, Tuple


def logistic_2pl(theta: float, a: float, b: float) -> float:
    """Hàm đặc trưng câu hỏi ICC (2PL-IRT): P(u=1 | theta, a, b)."""
    z = max(-20.0, min(20.0, a * (theta - b)))
    return 1.0 / (1.0 + math.exp(-z))


def estimate_ability_mle(
    responses: List[int],
    items: List[Tuple[float, float]],
    max_iter: int = 30,
) -> float:
    """
    Ước lượng năng lực thí sinh theta bằng Newton-Raphson kết hợp tìm kiếm theo tia Armijo.
    Dùng chuẩn tắc MAP N(0, 1) để đảm bảo hàm log-hợp lý lõm chặt và không phân kỳ khi đúng/sai 100%.
    """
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
        # Armijo backtracking line search
        alpha = 1.0
        while alpha > 1e-4:
            cand = theta - alpha * step
            cand_ll = -0.5 * cand * cand
            cur_ll = -0.5 * theta * theta
            for u, (a, b) in zip(responses, items):
                pc = max(1e-12, min(1.0 - 1e-12, logistic_2pl(cand, a, b)))
                pt = max(1e-12, min(1.0 - 1e-12, logistic_2pl(theta, a, b)))
                cand_ll += u * math.log(pc) + (1 - u) * math.log(1.0 - pc)
                cur_ll += u * math.log(pt) + (1 - u) * math.log(1.0 - pt)
            if cand_ll >= cur_ll - 1e-4 * alpha * grad * step:
                break
            alpha *= 0.5

        theta -= alpha * step
        if abs(alpha * step) < 1e-5:
            break

    return round(max(-4.0, min(4.0, theta)), 4)


def _gauss_hermite_21_grid() -> Tuple[List[float], List[float]]:
    """Lưới cầu phương 21 điểm nút trên phân phối tiên nghiệm N(0, 1)."""
    nodes = [-4.0 + 0.4 * k for k in range(21)]
    raw_weights = [math.exp(-0.5 * x * x) for x in nodes]
    total = sum(raw_weights)
    weights = [w / total for w in raw_weights]
    return nodes, weights


def estimate_2pl_em(
    response_matrix: List[List[int]],
    max_iter: int = 20,
    tol: float = 1e-3,
) -> Dict:
    """
    Ước lượng đồng thời (a_i, b_i) bằng thuật toán EM (Bock & Aitkin, 1981)
    và năng lực thí sinh theta_j bằng Newton-Raphson.
    """
    if not response_matrix or not response_matrix[0]:
        raise ValueError("Ma trận phản hồi U không được rỗng.")

    n_students = len(response_matrix)
    n_items = len(response_matrix[0])
    for row in response_matrix:
        if len(row) != n_items:
            raise ValueError("Tất cả thí sinh phải có cùng số lượng câu trả lời.")

    nodes, prior_w = _gauss_hermite_21_grid()
    n_nodes = len(nodes)

    # Khởi tạo tham số câu hỏi (a_i, b_i) từ tỷ lệ đúng p_i
    a_params = [1.0] * n_items
    b_params = []
    for i in range(n_items):
        p_i = sum(response_matrix[j][i] for j in range(n_students)) / n_students
        p_clamped = max(0.05, min(0.95, p_i))
        b_params.append(max(-3.0, min(3.0, -math.log(p_clamped / (1.0 - p_clamped)))))

    for _ in range(max_iter):
        # E-step: tính phân phối hậu nghiệm tại 21 điểm nút
        r_ik = [[0.0] * n_nodes for _ in range(n_items)]
        n_k = [0.0] * n_nodes

        p_grid = [
            [logistic_2pl(nodes[k], a_params[i], b_params[i]) for k in range(n_nodes)]
            for i in range(n_items)
        ]

        for j in range(n_students):
            row = response_matrix[j]
            log_post = []
            max_lp = -1e18
            for k in range(n_nodes):
                lp = math.log(max(prior_w[k], 1e-15))
                for i in range(n_items):
                    p = max(1e-12, min(1.0 - 1e-12, p_grid[i][k]))
                    lp += math.log(p) if row[i] == 1 else math.log(1.0 - p)
                log_post.append(lp)
                if lp > max_lp:
                    max_lp = lp

            exp_post = [math.exp(lp - max_lp) for lp in log_post]
            denom = sum(exp_post) or 1.0
            post = [v / denom for v in exp_post]

            for k in range(n_nodes):
                pk = post[k]
                n_k[k] += pk
                for i in range(n_items):
                    if row[i] == 1:
                        r_ik[i][k] += pk

        # M-step: cực đại hóa kỳ vọng log-hợp lý cho từng câu hỏi bằng Newton 2 chiều
        max_delta = 0.0
        for i in range(n_items):
            a = a_params[i]
            b = b_params[i]
            for _newton in range(8):
                ga = -0.1 * (a - 1.0)
                gb = -0.1 * b
                haa = -0.1
                hbb = -0.1
                hab = 0.0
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
                    hab += nk * (diff * (-1.0) + w * a * (th - b))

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
            a_params[i] = a
            b_params[i] = b

        if max_delta < tol:
            break

    item_tuples = [(a_params[i], b_params[i]) for i in range(n_items)]
    thetas = [estimate_ability_mle(row, item_tuples) for row in response_matrix]

    # Tính hàm thông tin đề thi TIF trên lưới [-3, 3]
    tif_curve = []
    for step in range(-30, 31, 5):
        th = step / 10.0
        info = 0.0
        for a, b in item_tuples:
            p = logistic_2pl(th, a, b)
            info += (a * a) * p * (1.0 - p)
        tif_curve.append({"theta": th, "tif": round(info, 4)})

    items_out = [
        {
            "item_index": i + 1,
            "a": round(a_params[i], 4),
            "b": round(b_params[i], 4),
            "is_noisy": a_params[i] < 0.3,
        }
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
    items: List[Tuple[float, float]] | None = None,
    seed: int = 42,
) -> Tuple[List[List[int]], List[float]]:
    """Sinh dữ liệu mô phỏng N(0,1) chuẩn bị cho kiểm chứng N4."""
    rng = random.Random(seed)
    if items is None:
        items = [
            (round(rng.uniform(0.6, 2.0), 3), round(rng.uniform(-2.0, 2.0), 3))
            for _ in range(60)
        ]

    true_thetas = [rng.gauss(0.0, 1.0) for _ in range(num_students)]
    matrix: List[List[int]] = []
    for th in true_thetas:
        row = [1 if rng.random() < logistic_2pl(th, a, b) else 0 for a, b in items]
        matrix.append(row)
    return matrix, true_thetas
