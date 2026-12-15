"""Optional HiGHS adapter for the parallel assembly extension."""
from typing import List

import numpy as np
from scipy.optimize import Bounds, LinearConstraint, milp
from scipy.sparse import csc_matrix


def solve_minimax(
    num_forms: int, info_matrix: list[list[float]], cell_indices: dict,
    matrix_spec: dict, target: list[float], time_limit_sec: float,
):
    n_items = len(info_matrix)
    n_grid = len(target)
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
    return milp(
        c=c_obj,
        integrality=integrality,
        bounds=Bounds(lb_var, ub_var),
        constraints=LinearConstraint(A_mat, lb=np.array(con_lb), ub=np.array(con_ub)),
        options={"time_limit": time_limit_sec, "mip_rel_gap": 1e-4},
    )
