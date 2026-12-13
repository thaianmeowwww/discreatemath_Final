"""
Tập lệnh tái lập toàn bộ thực nghiệm N1–N4 & 2 Hướng mở rộng (SEED = 20261217, 30 lần lặp).
Xuất bảng kết quả trực tiếp ra benchmarks/EXPERIMENT_SUMMARY.md để đưa vào báo cáo.
"""

import csv
import math
import os
import statistics
import sys
import time
from typing import List, Tuple

sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), "..")))
from core.collusion import evaluate_false_positive_rate
from core.irt import estimate_2pl_em
from core.milp_assembly import assemble_parallel_exams_milp
from core.permutations import (
    count_derangements,
    fisher_yates_shuffle,
    generate_deranged_codes,
    generate_permutation_code,
    gilbert_varshamov_bound,
    martinez_derangement,
    rejection_derangement,
    singleton_bound,
)
from core.question_generator import generate_question_bank

SEED = 20261217


def _median_iqr(vals: List[float]) -> Tuple[float, float]:
    s = sorted(vals)
    med = statistics.median(s)
    qs = statistics.quantiles(s, n=4)
    return med, qs[2] - qs[0]


def run_n1() -> dict:
    bank = generate_question_bank(3000, seed=SEED)
    times_ms = []
    res = {}
    for run in range(30):
        t0 = time.perf_counter()
        res = generate_deranged_codes(num_questions=60, num_codes=24, seed=SEED + run)
        times_ms.append((time.perf_counter() - t0) * 1000.0)
    med, iqr = _median_iqr(times_ms)
    return {
        "bank_size": len(bank),
        "codes_generated": res["num_codes"],
        "min_distance": res["min_distance"],
        "median_ms": round(med, 3),
        "iqr_ms": round(iqr, 3),
    }


def run_n2() -> dict:
    n_samples = 24000
    fy_counts = {}
    items4 = [1, 2, 3, 4]
    for s in range(n_samples):
        p = tuple(fisher_yates_shuffle(items4, seed=SEED + s))
        fy_counts[p] = fy_counts.get(p, 0) + 1
    exp_fy = n_samples / 24.0
    chi2_fy = sum((c - exp_fy) ** 2 / exp_fy for c in fy_counts.values())

    n_der = 9000
    mpp_counts = {}
    rej_attempts = []
    for s in range(n_der):
        p = tuple(martinez_derangement(items4, seed=SEED + s))
        mpp_counts[p] = mpp_counts.get(p, 0) + 1
        if s < 2000:
            _, att = rejection_derangement(items4, seed=SEED + s)
            rej_attempts.append(att)
    exp_mpp = n_der / 9.0
    chi2_mpp = sum((c - exp_mpp) ** 2 / exp_mpp for c in mpp_counts.values())

    return {
        "fy_q4_chi2": round(chi2_fy, 3),
        "fy_q4_df": 23,
        "mpp_q4_chi2": round(chi2_mpp, 3),
        "mpp_q4_df": 8,
        "rejection_mean_attempts_q4": round(sum(rej_attempts) / len(rej_attempts), 3),
        "theoretical_attempts_q4": round(math.factorial(4) / count_derangements(4), 3),
    }


def run_n3() -> List[dict]:
    rows = []
    configs = [(5, 4), (5, 5), (6, 4), (6, 5), (6, 6), (8, 6), (8, 8), (10, 8), (10, 10), (12, 10), (12, 12)]
    for q, d in configs:
        gv = gilbert_varshamov_bound(q, d)
        sb = singleton_bound(q, d)
        cap = min(sb, 60)
        res = generate_permutation_code(q, num_codes=cap, min_distance=d, seed=SEED, max_attempts=3000)
        rows.append({"q": q, "d": d, "gv": gv, "found": res["num_codes"], "singleton": sb})
    return rows


def run_n4() -> List[dict]:
    sim_path = os.path.join("data", "irt_sim_2000x60.csv")
    true_path = os.path.join("data", "irt_true_params_60.csv")
    if not os.path.exists(sim_path):
        raise FileNotFoundError("Hãy chạy `python scripts/generate_dataset.py` trước.")

    with open(sim_path, "r", encoding="utf-8") as f:
        reader = csv.reader(f)
        next(reader)
        mat = [[int(v) for v in row] for row in reader]

    with open(true_path, "r", encoding="utf-8") as f:
        reader = csv.DictReader(f)
        true_items = [(float(r["a_true"]), float(r["b_true"])) for r in reader]

    results = []
    for m in [500, 1000, 2000]:
        sub_mat = [row[:20] for row in mat[:m]]
        sub_true = true_items[:20]
        t0 = time.perf_counter()
        est = estimate_2pl_em(sub_mat, max_iter=15, tol=1e-3)
        elapsed = time.perf_counter() - t0
        rmse_a = math.sqrt(sum((est["items"][i]["a"] - sub_true[i][0]) ** 2 for i in range(20)) / 20)
        rmse_b = math.sqrt(sum((est["items"][i]["b"] - sub_true[i][1]) ** 2 for i in range(20)) / 20)
        results.append({"M": m, "rmse_a": round(rmse_a, 4), "rmse_b": round(rmse_b, 4), "time_s": round(elapsed, 2)})
    return results


def main() -> None:
    print("Đang chạy N1...")
    n1 = run_n1()
    print("Đang chạy N2...")
    n2 = run_n2()
    print("Đang chạy N3...")
    n3 = run_n3()
    print("Đang chạy N4...")
    n4 = run_n4()
    print("Đang chạy Mở rộng 1 (MILP van der Linden)...")
    bank = generate_question_bank(200, seed=SEED)
    milp_res = assemble_parallel_exams_milp(
        item_pool=bank,
        num_forms=2,
        matrix_spec={("Tổ hợp & Hoán vị", "Nhận biết"): 2, ("Lý thuyết Đồ thị", "Thông hiểu"): 2},
    )
    print("Đang chạy Mở rộng 2 (Wollack omega FPR)...")
    fpr_res = evaluate_false_positive_rate(rows=4, cols=5, num_items=40, alpha=0.01, trials=20, seed=SEED)

    os.makedirs("benchmarks", exist_ok=True)
    out_path = os.path.join("benchmarks", "EXPERIMENT_SUMMARY.md")
    lines = [
        "# Kết quả thực nghiệm tự động ExamGen (SEED = 20261217)",
        "",
        "## N1. Quy mô & Tốc độ sinh 24 mã đề (60 câu, 30 lần lặp)",
        f"- Ngân hàng câu hỏi: **{n1['bank_size']}** câu",
        f"- Sinh {n1['codes_generated']} mã đề (d_min = {n1['min_distance']}): **Median = {n1['median_ms']} ms | IQR = {n1['iqr_ms']} ms** (Mục tiêu < 10.000 ms)",
        "",
        "## N2. Kiểm định Chi-bình phương tính đều",
        f"- Fisher-Yates (q=4, 24.000 mẫu): chi2 = **{n2['fy_q4_chi2']}** (df = {n2['fy_q4_df']})",
        f"- MPP Derangement (q=4, 9.000 mẫu): chi2 = **{n2['mpp_q4_chi2']}** (df = {n2['mpp_q4_df']})",
        f"- Lấy mẫu loại bỏ q=4: trung bình **{n2['rejection_mean_attempts_q4']}** lần thử (lý thuyết: {n2['theoretical_attempts_q4']})",
        "",
        "## N3. Bảng cỡ mã hoán vị so với cận GV và Singleton",
        "| q | d | Cận dưới GV | Cỡ mã tìm được | Cận trên Singleton |",
        "|---:|---:|---:|---:|---:|",
    ]
    for r in n3:
        lines.append(f"| {r['q']} | {r['d']} | {r['gv']} | {r['found']} | {r['singleton']} |")

    lines.extend([
        "",
        "## N4. IRT 2PL (RMSE giảm theo cỡ mẫu M)",
        "| Cỡ mẫu M | RMSE(a) | RMSE(b) | Thời gian (s) |",
        "|---:|---:|---:|---:|",
    ])
    for r in n4:
        lines.append(f"| {r['M']} | {r['rmse_a']} | {r['rmse_b']} | {r['time_s']} |")

    lines.extend([
        "",
        "## Mở rộng 1: Lắp ráp đề song song MILP (van der Linden, 2005)",
        f"- Bộ giải: **{milp_res['solver']}**",
        f"- Sai lệch TIF cực đại (UB): **{milp_res['upper_bound']}** | LB: **{milp_res['lower_bound']}** | Gap: **{milp_res['mip_gap']}**",
        "",
        "## Mở rộng 2: Chỉ số sao chép omega (Wollack, 1997) – Tỷ lệ báo động giả dưới H0",
        f"- Phòng {fpr_res['room_shape']}, {fpr_res['trials']} lần lặp, alpha = {fpr_res['alpha']} (Bonferroni)",
        f"- Tổng cạnh kiểm định: {fpr_res['total_edges_tested']} | Edge FPR: **{fpr_res['edge_fpr']}** | FWER: **{fpr_res['family_wise_error_rate']}**",
    ])

    with open(out_path, "w", encoding="utf-8") as f:
        f.write("\n".join(lines) + "\n")
    print(f"Hoàn thành! Đã lưu báo cáo tại {out_path}.")


if __name__ == "__main__":
    main()
