# core/irt.py
import math
from typing import List, Tuple

def estimate_ability_mle(responses: List[int], items: List[Tuple[float, float]], max_iter: int = 30) -> float:
    """Ước lượng năng lực thí sinh theta bằng Newton-Raphson trên mô hình 2PL-IRT."""
    theta = 0.0
    for _ in range(max_iter):
        grad = -theta  # Tiên nghiệm chuẩn N(0, 1) (MAP) giúp tránh phân kỳ khi đúng/sai 100%
        hess = -1.0
        for u, (a, b) in zip(responses, items):
            z = max(-20.0, min(20.0, a * (theta - b)))
            p = 1.0 / (1.0 + math.exp(-z))
            grad += a * (u - p)
            hess -= (a ** 2) * p * (1.0 - p)
        step = grad / hess
        theta -= step
        if abs(step) < 1e-5:
            break
    return round(max(-3.5, min(3.5, theta)), 4)