"""
Mô-đun xếp sơ đồ chỗ ngồi chống gian lận trên Đồ thị vua tổng quát (T5):
- Phép tô tường minh đạt đúng sắc số (r + 1)^2 trên lưới đầy đủ.
- Thuật toán DSATUR cân bằng cho phòng thi có ghế hỏng / lối đi.
- Đếm ghế trong các khối Chebyshev để tìm clique lớn nhất (M4).
"""

from typing import Dict, List, Set, Tuple


def build_kings_graph(
    rows: int,
    cols: int,
    broken_seats: Set[Tuple[int, int]],
    radius: int = 1,
) -> Dict[Tuple[int, int], List[Tuple[int, int]]]:
    active = [
        (r, c)
        for r in range(rows)
        for c in range(cols)
        if (r, c) not in broken_seats
    ]
    adj: Dict[Tuple[int, int], List[Tuple[int, int]]] = {u: [] for u in active}
    for r, c in active:
        for other_r in range(max(0, r - radius), min(rows, r + radius + 1)):
            for other_c in range(max(0, c - radius), min(cols, c + radius + 1)):
                other = (other_r, other_c)
                if other > (r, c) and other in adj:
                    adj[r, c].append(other)
                    adj[other].append((r, c))
    return adj


def explicit_chebyshev_coloring(rows: int, cols: int, radius: int = 1) -> Dict:
    """Phép tô màu tường minh cho lưới đầy đủ khoảng cách Chebyshev r (Định lý 4.6 - T5)."""
    if rows <= 0 or cols <= 0:
        raise ValueError("Kích thước phòng thi R, C phải dương.")
    if radius < 1:
        raise ValueError("Bán kính Chebyshev r phải >= 1.")

    mod = radius + 1
    width = min(cols, mod)
    seat_assignments: Dict[str, int] = {}
    used_colors: Set[int] = set()
    color_counts: Dict[int, int] = {}
    for r in range(rows):
        for c in range(cols):
            code = (r % mod) * width + (c % mod) + 1
            seat_assignments[f"{r}-{c}"] = code
            used_colors.add(code)
            color_counts[code] = color_counts.get(code, 0) + 1

    chromatic_bound = min(rows, mod) * min(cols, mod)
    return {
        "rows": rows,
        "cols": cols,
        "radius": radius,
        "active_seats": rows * cols,
        "chromatic_number": chromatic_bound,
        "used_colors": len(used_colors),
        "acr_percent": 0.0,
        "color_counts": color_counts,
        "seat_assignments": seat_assignments,
    }


def find_max_clique_bron_kerbosch(
    adj: Dict[Tuple[int, int], List[Tuple[int, int]]],
    max_nodes_exact: int = 120,
) -> int:
    """Thuật toán Bron–Kerbosch có chọn trục (pivoting) tìm kích thước clique cực đại omega(G)."""
    if not adj:
        return 0
    adj_sets: Dict[Tuple[int, int], Set[Tuple[int, int]]] = {u: set(nbrs) for u, nbrs in adj.items()}
    best = 1

    if len(adj) > max_nodes_exact:
        for u, nbrs in adj_sets.items():
            sub_nodes = nbrs | {u}
            sub_adj = {v: list(adj_sets[v] & sub_nodes) for v in sub_nodes}
            best = max(best, find_max_clique_bron_kerbosch(sub_adj, max_nodes_exact=len(sub_nodes) + 1))
        return best

    def _bk(R: Set[Tuple[int, int]], P: Set[Tuple[int, int]], X: Set[Tuple[int, int]]) -> None:
        nonlocal best
        if not P and not X:
            if len(R) > best:
                best = len(R)
            return
        if len(R) + len(P) <= best:
            return
        pivot = max(P | X, key=lambda v: len(P & adj_sets[v]))
        for v in list(P - adj_sets[pivot]):
            nbrs = adj_sets[v]
            _bk(R | {v}, P & nbrs, X & nbrs)
            P.remove(v)
            X.add(v)

    _bk(set(), set(adj_sets.keys()), set())
    return best


def _skew(counts: Dict[int, int]) -> int:
    return max(counts.values()) - min(counts.values())


def largest_seat_clique(
    rows: int, cols: int, broken_seats: Set[Tuple[int, int]], radius: int,
) -> int:
    """Every clique fits in a block of at most (radius + 1) seats per axis."""
    height = min(rows, radius + 1)
    width = min(cols, radius + 1)
    return max((
        sum((r, c) not in broken_seats
            for r in range(top, top + height) for c in range(left, left + width))
        for top in range(rows - height + 1)
        for left in range(cols - width + 1)
    ), default=0)


def solve_balanced_dsatur(
    rows: int,
    cols: int,
    broken_seats: Set[Tuple[int, int]],
    num_codes: int = 4,
    radius: int = 1,
) -> Dict:
    if rows <= 0 or cols <= 0:
        raise ValueError("Kích thước phòng thi R, C phải dương.")
    if num_codes < 1:
        raise ValueError("Số mã đề phải >= 1.")

    if radius < 1 or any(not (0 <= r < rows and 0 <= c < cols) for r, c in broken_seats):
        raise ValueError("Bán kính hoặc tọa độ ghế không hợp lệ.")
    adj = build_kings_graph(rows, cols, broken_seats, radius)
    if not adj:
        raise ValueError("Không có ghế hoạt động.")
    clique_lb = largest_seat_clique(rows, cols, broken_seats, radius)
    if num_codes < clique_lb:
        raise ValueError(f"Cần ít nhất {clique_lb} mã đề để tránh xung đột.")
    uncolored = set(adj.keys())
    colors: Dict[Tuple[int, int], int] = {}
    neighbor_colors: Dict[Tuple[int, int], Set[int]] = {u: set() for u in uncolored}
    color_counts: Dict[int, int] = {c: 0 for c in range(1, num_codes + 1)}

    while uncolored:
        best_u = max(uncolored, key=lambda u: (len(neighbor_colors[u]), len(adj[u]), u))
        used = neighbor_colors[best_u]
        available = [c for c in range(1, num_codes + 1) if c not in used]

        if not available:
            break
        chosen = min(available, key=lambda c: (color_counts[c], c))

        colors[best_u] = chosen
        color_counts[chosen] += 1
        uncolored.remove(best_u)

        for v in adj[best_u]:
            if v in uncolored:
                neighbor_colors[v].add(chosen)

    # Columns sharing a residue are separated by more than the radius.
    # Continue the row cycle across them to distribute incomplete last blocks.
    mod = radius + 1
    if num_codes >= mod * mod:
        for transpose in (False, True):
            height = cols if transpose else rows
            trial = {}
            counts = dict.fromkeys(color_counts, 0)
            for seat in adj:
                x, y = seat[::-1] if transpose else seat
                color = 1 + (y % mod) * mod + (x + (y // mod) * height) % mod
                trial[seat] = color
                counts[color] += 1
            if len(colors) < len(adj) or _skew(counts) < _skew(color_counts):
                colors, color_counts = trial, counts
    if len(colors) != len(adj) and num_codes >= min(rows, mod) * min(cols, mod):
        width = min(cols, mod)
        colors = {(r, c): (r % mod) * width + (c % mod) + 1 for r, c in adj}
        color_counts = dict.fromkeys(color_counts, 0)
        for color in colors.values():
            color_counts[color] += 1
    if len(colors) != len(adj):
        raise ValueError("DSATUR chưa tìm được cách xếp hợp lệ, hãy tăng số mã đề.")
    if any(colors[u] == colors[v] for u in adj for v in adj[u]):
        raise RuntimeError("Phát hiện xung đột sau khi tô màu.")
    acr = 0.0
    used_colors_count = sum(1 for cnt in color_counts.values() if cnt > 0)
    formatted_colors = {f"{r}-{c}": code for (r, c), code in colors.items()}
    return {
        "rows": rows,
        "cols": cols,
        "active_seats": len(adj),
        "acr_percent": acr,
        "lower_bound_clique": clique_lb,
        "max_min_skew": _skew(color_counts),
        "balanced": _skew(color_counts) <= 1,
        "used_colors": used_colors_count,
        "is_certified_optimal": used_colors_count == clique_lb,
        "color_counts": color_counts,
        "seat_assignments": formatted_colors,
    }
