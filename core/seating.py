from typing import Dict, List, Set, Tuple

def build_kings_graph(rows: int, cols: int, broken_seats: Set[Tuple[int, int]], radius: int = 1) -> Dict[Tuple[int, int], List[Tuple[int, int]]]:
    active = [
        (r, c)
        for r in range(rows)
        for c in range(cols)
        if (r, c) not in broken_seats
    ]
    adj: Dict[Tuple[int, int], List[Tuple[int, int]]] = {u: [] for u in active}
    for i in range(len(active)):
        for j in range(i + 1, len(active)):
            u, v = active[i], active[j]
            if max(abs(u[0] - v[0]), abs(u[1] - v[1])) <= radius:
                adj[u].append(v)
                adj[v].append(u)
    return adj

def solve_balanced_dsatur(rows: int, cols: int, broken_seats: Set[Tuple[int, int]], num_codes: int = 4, radius: int = 1) -> Dict:
    if rows <= 0 or cols <= 0:
        raise ValueError("Kích thước phòng thi R, C phải dương.")
    if num_codes < 1:
        raise ValueError("Số mã đề phải >= 1.")

    adj = build_kings_graph(rows, cols, broken_seats, radius)
    uncolored = set(adj.keys())
    colors: Dict[Tuple[int, int], int] = {}
    neighbor_colors: Dict[Tuple[int, int], Set[int]] = {u: set() for u in uncolored}
    color_counts: Dict[int, int] = {c: 0 for c in range(1, num_codes + 1)}

    while uncolored:
        best_u = max(uncolored, key=lambda u: (len(neighbor_colors[u]), len(adj[u])))
        used = neighbor_colors[best_u]
        available = [c for c in range(1, num_codes + 1) if c not in used]

        if available:
            chosen = min(available, key=lambda c: (color_counts[c], c))
        else:
            chosen = min(
                range(1, num_codes + 1),
                key=lambda c: (sum(1 for v in adj[best_u] if colors.get(v) == c), color_counts[c])
            )

        colors[best_u] = chosen
        color_counts[chosen] += 1
        uncolored.remove(best_u)

        for v in adj[best_u]:
            if v in uncolored:
                neighbor_colors[v].add(chosen)

    total_directed_edges = sum(len(neighbors) for neighbors in adj.values())
    conflict_edges = sum(
        1
        for u, neighbors in adj.items()
        for v in neighbors
        if colors[u] == colors[v]
    )
    acr = 0.0 if total_directed_edges == 0 else round((conflict_edges / total_directed_edges) * 100, 2)

    formatted_colors = {f"{r}-{c}": code for (r, c), code in colors.items()}
    return {
        "rows": rows,
        "cols": cols,
        "active_seats": len(adj),
        "acr_percent": acr,
        "color_counts": color_counts,
        "seat_assignments": formatted_colors,
    }
