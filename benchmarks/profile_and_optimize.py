"""
R8 Benchmark & Profiling:
So sánh hiệu năng trước/sau tối ưu (trung vị & IQR qua 30 lần chạy) và dùng cProfile xác định điểm nóng.
"""
import cProfile
import io
import pstats
import random
import statistics
import time
from typing import List


def _naive_hamming_matrix(codes: List[List[int]]) -> List[List[int]]:
    """Phiên bản chưa tối ưu: tính đầy đủ n x n cặp (lặp đối xứng + không dùng tuple/zip nhanh)."""
    k = len(codes)
    m = len(codes[0])
    mat = [[0] * k for _ in range(k)]
    for i in range(k):
        for j in range(k):
            d = 0
            for pos in range(m):
                if codes[i][pos] != codes[j][pos]:
                    d += 1
            mat[i][j] = d
    return mat


def _optimized_hamming_matrix(codes: List[List[int]]) -> List[List[int]]:
    """Vòng tối ưu 1: khai thác tính đối xứng d(i,j)=d(j,i), đường chéo = 0 và phép đếm zip."""
    k = len(codes)
    mat = [[0] * k for _ in range(k)]
    for i in range(k):
        ci = codes[i]
        for j in range(i + 1, k):
            d = sum(1 for a, b in zip(ci, codes[j]) if a != b)
            mat[i][j] = d
            mat[j][i] = d
    return mat


def _median_and_iqr(samples_ms: List[float]) -> tuple[float, float]:
    s = sorted(samples_ms)
    med = statistics.median(s)
    q1 = statistics.quantiles(s, n=4)[0]
    q3 = statistics.quantiles(s, n=4)[2]
    return med, q3 - q1


def main() -> None:
    rng = random.Random(42)
    codes = [rng.sample(range(1, 61), 60) for _ in range(24)]

    # 1. Profiling điểm nóng trên phiên bản chưa tối ưu
    pr = cProfile.Profile()
    pr.enable()
    for _ in range(200):
        _naive_hamming_matrix(codes)
    pr.disable()
    s_io = io.StringIO()
    pstats.Stats(pr, stream=s_io).sort_stats("tottime").print_stats(5)
    print("=== cProfile Top Hotspots (Before Optimization) ===")
    print(s_io.getvalue())

    # 2. Đo 30 lần chạy lặp: Trước vs. Sau tối ưu
    before_ms, after_ms = [], []
    for _ in range(30):
        t0 = time.perf_counter()
        for _ in range(50):
            _naive_hamming_matrix(codes)
        before_ms.append((time.perf_counter() - t0) * 1000)

        t1 = time.perf_counter()
        for _ in range(50):
            _optimized_hamming_matrix(codes)
        after_ms.append((time.perf_counter() - t1) * 1000)

    med_b, iqr_b = _median_and_iqr(before_ms)
    med_a, iqr_a = _median_and_iqr(after_ms)
    speedup = med_b / max(1e-9, med_a)
    print(f"Trước tối ưu : Median = {med_b:.3f} ms | IQR = {iqr_b:.3f} ms")
    print(f"Sau tối ưu   : Median = {med_a:.3f} ms | IQR = {iqr_a:.3f} ms")
    print(f"Tốc độ tăng  : {speedup:.2f}x")


if __name__ == "__main__":
    main()
