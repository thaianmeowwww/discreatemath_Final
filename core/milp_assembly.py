"""
Hướng mở rộng 1 (+1.0đ): Lắp ráp đề thi song song bằng Quy hoạch nguyên hỗn hợp (MILP)
theo mô hình minimax của van der Linden (2005).
"""

from typing import Dict, List, Optional, Tuple
from core.irt import logistic_2pl


def item_information_2pl(theta: float, a: float, b: float) -> float:
    p = logistic_2pl(theta, a, b)
    return (a * a) * p * (1.0 - p)


def _greedy_fallback_assembly(
    item_pool: List[Dict],
    num_forms: int,
    matrix_spec: Dict[Tuple[str, str], int],
    theta_grid: List[float],
    target_tif: List[float],
) -> Dict:
    used_ids = set()
    forms: List[List[Dict]] = [[] for _ in range(num_forms)]
    form_tifs = [[0.0] * len(theta_grid) for _ in range(num_forms)]

    for (topic, level), req_count in matrix_spec.items():
        candidates = [
            it for it in item_pool
            if it["topic"] == topic and it["level"] == level and it["id"] not in used_ids
        ]
        if len(candidates) < req_count * num_forms:
            raise ValueError(f"Không đủ câu hỏi ở ô ({topic}, {level}).")
        candidates.sort(
            key=lambda it: sum(item_information_2pl(th, it["a_param"], it["b_param"]) for th in theta_grid),
            reverse=True,
        )
        idx = 0
        for r in range(req_count):
            order = range(num_forms) if r % 2 == 0 else range(num_forms - 1, -1, -1)
            for s in order:
                chosen = candidates[idx]
                idx += 1
                used_ids.add(chosen["id"])
                forms[s].append(chosen)
                for m, th in enumerate(theta_grid):
                    form_tifs[s][m] += item_information_2pl(th, chosen["a_param"], chosen["b_param"])

    max_dev = max(abs(form_tifs[s][m] - target_tif[m]) for s in range(num_forms) for m in range(len(theta_grid)))
    return {
        "solver": "Greedy-Snake-Fallback",
        "num_forms": num_forms,
        "theta_grid": theta_grid,
        "target_tif": [round(v, 4) for v in target_tif],
        "tif_by_form": [[round(v, 4) for v in row] for row in form_tifs],
        "max_tif_deviation": round(max_dev, 6),
        "lower_bound": 0.0,
        "upper_bound": round(max_dev, 6),
        "mip_gap": None,
        "forms": [[it["id"] for it in f] for f in forms],
    }


def assemble_parallel_exams_milp(
    item_pool: List[Dict],
    num_forms: int,
    matrix_spec: Dict[Tuple[str, str], int],
    theta_grid: Optional[List[float]] = None,
    target_tif: Optional[List[float]] = None,
    time_limit_sec: float = 10.0,
) -> Dict:
    """Lắp ráp S đề thi song song tối ưu bằng MILP (HiGHS qua SciPy) theo van der Linden (2005)."""
    if num_forms < 1:
        raise ValueError("Số đề song song phải >= 1.")
    if not item_pool or not matrix_spec:
        raise ValueError("Ngân hàng câu hỏi và ma trận đề thi không được rỗng.")

    grid = theta_grid if theta_grid is not None else [-2.0, -1.0, 0.0, 1.0, 2.0]
    n_grid = len(grid)

    relevant_items: List[Dict] = []
    cell_indices: Dict[Tuple[str, str], List[int]] = {}
    for (topic, level), req_count in matrix_spec.items():
        matched = [it for it in item_pool if it["topic"] == topic and it["level"] == level]
        if len(matched) < req_count * num_forms:
            raise ValueError(f"Không đủ câu hỏi ở ô ({topic}, {level}): cần {req_count * num_forms}, có {len(matched)}.")
        start_idx = len(relevant_items)
        relevant_items.extend(matched)
        cell_indices[(topic, level)] = list(range(start_idx, len(relevant_items)))

    n_items = len(relevant_items)
    info_matrix = [
        [item_information_2pl(th, float(it["a_param"]), float(it["b_param"])) for th in grid]
        for it in relevant_items
    ]

    if target_tif is None:
        target = [0.0] * n_grid
        for (topic, level), req_count in matrix_spec.items():
            idxs = cell_indices[(topic, level)]
            for m in range(n_grid):
                target[m] += req_count * (sum(info_matrix[i][m] for i in idxs) / len(idxs))
    else:
        if len(target_tif) != n_grid:
            raise ValueError("target_tif phải có cùng độ dài với theta_grid.")
        target = [float(v) for v in target_tif]

    try:
        import numpy as np
        from scipy.optimize import Bounds, LinearConstraint, milp
        from scipy.sparse import csc_matrix
    except ImportError:
        return _greedy_fallback_assembly(relevant_items, num_forms, matrix_spec, grid, target)

    n_x = num_forms * n_items
    n_vars = n_x + 1
    y_idx = n_x

    c_obj = np.zeros(n_vars, dtype=float)
    c_obj[y_idx] = 1.0

    integrality = np.ones(n_vars, dtype=int)
    integrality[y_idx] = 0

    lb_var = np.zeros(n_vars, dtype=float)
    ub_var = np.ones(n_vars, dtype=float)
    ub_var[y_idx] = np.inf

    rows_idx: List[int] = []
    cols_idx: List[int] = []
    vals: List[float] = []
    con_lb: List[float] = []
    con_ub: List[float] = []
    row_id = 0

    for i in range(n_items):
        for s in range(num_forms):
            rows_idx.append(row_id)
            cols_idx.append(s * n_items + i)
            vals.append(1.0)
        con_lb.append(-np.inf)
        con_ub.append(1.0)
        row_id += 1

    for s in range(num_forms):
        for (topic, level), req_count in matrix_spec.items():
            for i in cell_indices[(topic, level)]:
                rows_idx.append(row_id)
                cols_idx.append(s * n_items + i)
                vals.append(1.0)
            con_lb.append(float(req_count))
            con_ub.append(float(req_count))
            row_id += 1

    for s in range(num_forms):
        for m in range(n_grid):
            for i in range(n_items):
                val = info_matrix[i][m]
                if val > 0.0:
                    rows_idx.append(row_id)
                    cols_idx.append(s * n_items + i)
                    vals.append(val)
            rows_idx.append(row_id)
            cols_idx.append(y_idx)
            vals.append(-1.0)
            con_lb.append(-np.inf)
            con_ub.append(target[m])
            row_id += 1

            for i in range(n_items):
                val = info_matrix[i][m]
                if val > 0.0:
                    rows_idx.append(row_id)
                    cols_idx.append(s * n_items + i)
                    vals.append(-val)
            rows_idx.append(row_id)
            cols_idx.append(y_idx)
            vals.append(-1.0)
            con_lb.append(-np.inf)
            con_ub.append(-target[m])
            row_id += 1

    A_mat = csc_matrix((vals, (rows_idx, cols_idx)), shape=(row_id, n_vars))
    res = milp(
        c=c_obj,
        integrality=integrality,
        bounds=Bounds(lb_var, ub_var),
        constraints=LinearConstraint(A_mat, lb=np.array(con_lb), ub=np.array(con_ub)),
        options={"time_limit": time_limit_sec, "mip_rel_gap": 1e-4},
    )

    if not res.success or res.x is None:
        return _greedy_fallback_assembly(relevant_items, num_forms, matrix_spec, grid, target)

    sol = res.x
    forms: List[List[str]] = [[] for _ in range(num_forms)]
    tif_by_form: List[List[float]] = []
    for s in range(num_forms):
        chosen_indices = [i for i in range(n_items) if sol[s * n_items + i] > 0.5]
        forms[s] = [relevant_items[i]["id"] for i in chosen_indices]
        tif_s = [sum(info_matrix[i][m] for i in chosen_indices) for m in range(n_grid)]
        tif_by_form.append([round(v, 4) for v in tif_s])

    ub = float(res.fun)
    lb = float(getattr(res, "mip_dual_bound", ub))
    gap = float(getattr(res, "mip_gap", 0.0))

    return {
        "solver": "HiGHS-MILP (van der Linden, 2005)",
        "status": int(res.status),
        "num_forms": num_forms,
        "theta_grid": grid,
        "target_tif": [round(v, 4) for v in target],
        "tif_by_form": tif_by_form,
        "max_tif_deviation": round(ub, 6),
        "lower_bound": round(max(0.0, lb), 6),
        "upper_bound": round(ub, 6),
        "mip_gap": round(max(0.0, gap), 6),
        "forms": forms,
    }
