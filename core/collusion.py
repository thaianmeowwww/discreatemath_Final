"""
Mô-đun phát hiện sao chép bài (Hướng mở rộng Chương 7):
Kết hợp chỉ số thống kê Wollack (trùng đáp án sai) với khoảng cách Chebyshev trên Đồ thị vua.
"""

import math
from typing import Dict, List


def detect_collusion_pairs(
    students: List[Dict],
    z_threshold: float = 3.0,
    max_chebyshev_dist: int = 2,
) -> List[Dict]:
    """
    Bộ lọc kép: chỉ gắn cờ cặp thí sinh (u, v) khi d_inf(u, v) <= max_chebyshev_dist
    VÀ chỉ số thống kê Wollack z >= z_threshold.
    """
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

            wrong_matches = sum(
                1 for a, b, k in zip(ans1, ans2, key) if a != k and a == b
            )
            # Xác suất trùng ngẫu nhiên trên 3 phương án nhiễu (1/3 * 1/3 = 1/9)
            expected = q * (1.0 / 9.0)
            std = math.sqrt(q * (1.0 / 9.0) * (8.0 / 9.0))
            z_score = round((wrong_matches - expected) / max(std, 1e-6), 2)

            if z_score >= z_threshold:
                flagged.append(
                    {
                        "student_1": s1["id"],
                        "student_2": s2["id"],
                        "chebyshev_dist": dist,
                        "wrong_matches": wrong_matches,
                        "z_score": z_score,
                        "status": "NGHI_VAN_SAO_CHEP",
                    }
                )
    return flagged
