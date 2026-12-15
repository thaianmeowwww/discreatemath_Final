"""Run from the repository root. Run Rscript benchmarks/compare_mirt.R first for N4."""
import csv
import math
import os
import random
import statistics
import sys
import tempfile
import time
from collections import Counter
from itertools import permutations
from pathlib import Path

os.environ.setdefault("OPENBLAS_NUM_THREADS", "1")
sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from scipy.stats import chisquare

from backend.schemas import GenerateExamRequest
from backend.services.exams import generate_exam, load_bank
from backend.services.grading import grade_rows
from core.collusion import evaluate_false_positive_rate
from core.irt import estimate_2pl_em, simulate_2pl_responses
from core.milp_assembly import assemble_parallel_exams_milp
from core.permutations import (
    fisher_yates_shuffle, generate_permutation_code, gilbert_varshamov_bound,
    martinez_derangement, singleton_bound,
)
from core.question_generator import generate_question_bank

SEED = 42


def _median_iqr(values):
    q1, median, q3 = statistics.quantiles(values, method="inclusive")
    return median, q3 - q1


def run_n1():
    bank = load_bank()
    request = GenerateExamRequest.model_validate({
        "num_questions": 60, "num_codes": 24, "seed": SEED, "min_distance": 60,
        "matrix_cells": [{"topic": q.topic, "level": q.level, "count": 30} for q in bank[:2]],
    })
    # Exclude one-time initialization and cache effects from the timing sample.
    generate_exam(request)
    times = []
    for _ in range(30):
        start = time.perf_counter()
        result = generate_exam(request)
        times.append((time.perf_counter()-start)*1000)
        assert len(result["codes"]) == 24 and result["min_distance"] == 60
        for form in result["codes"]:
            assert Counter((i["topic"], i["level"]) for i in form["items"]) == {
                (q.topic, q.level): 30 for q in bank[:2]
            }
    # Build an independent answer oracle from the bank, never from the returned key.
    answers = {q.id: q.options["ABCD".index(q.answer)] for q in bank}
    rows, expected = [], []
    rng = random.Random(SEED)
    for i in range(500):
        form = result["codes"][i % 24]
        row = {"exam_id": result["exam_id"], "student_id": str(i), "exam_code": form["code_id"]}
        bits = [0] * 60
        for j, question in enumerate(form["items"], 1):
            index = question["shuffledOptions"].index(answers[question["id"]])
            bit = rng.randrange(2)
            row[f"q{j}"] = "ABCD"[(index + 1 - bit) % 4]
            bits[question["origPos"]-1] = bit
        rows.append(row)
        expected.append(bits)
    scores = grade_rows(rows, result["exam_id"])
    hits = sum(s["binary_responses"] == bits for s, bits in zip(scores, expected))
    med, iqr = _median_iqr(times)
    return f"{len(bank)} câu, 24 mã × 60 câu. Trung vị {med:.3f} ms, IQR {iqr:.3f} ms, tối đa {max(times):.3f} ms. Chấm đúng {hits}/500 phiếu mô phỏng."


def run_n2():
    lines = ["|q|Bộ sinh|Số trạng thái|Cỡ nhóm|χ²|p|","|---:|---|---:|---:|---:|---:|"]
    for q in range(2, 9):
        base = list(range(q))
        for gen in (fisher_yates_shuffle, martinez_derangement):
            outcomes = [p for p in permutations(base)
                        if gen is fisher_yates_shuffle or all(a != b for a,b in enumerate(p))]
            rng = random.Random(SEED)
            counts = Counter(tuple(gen(base, seed=rng.getrandbits(64))) for _ in range(100_000))
            obs = [counts[p] for p in outcomes]
            assert sum(obs) == 100_000
            if len(obs) == 1:
                lines.append(f"|{q}|{gen.__name__}|1|1|—|—|")
                continue
            width = 3 if len(obs) == 40320 else 1
            stat, p = chisquare([sum(obs[i:i+width]) for i in range(0,len(obs),width)])
            lines.append(f"|{q}|{gen.__name__}|{len(obs)}|{width}|{stat:.4f}|{p:.6f}|")
    return lines


def run_n3() -> list[dict]:
    rows = []
    configs = [(5, 4), (5, 5), (6, 4), (6, 5), (6, 6), (8, 6), (8, 8), (10, 8), (10, 10), (12, 10), (12, 12)]
    for q, d in configs:
        gv = gilbert_varshamov_bound(q, d)
        sb = singleton_bound(q, d)
        cap = min(sb, 60)
        res = generate_permutation_code(q, num_codes=cap, min_distance=d, seed=SEED, max_attempts=3000)
        rows.append({"q": q, "d": d, "gv": gv, "found": res["num_codes"], "singleton": sb})
    return rows


def _read(path):
    with open(path, encoding="utf-8-sig", newline="") as stream:
        return list(csv.DictReader(stream))


def _rmse(a,b):
    return math.sqrt(statistics.mean((x-y)**2 for x,y in zip(a,b,strict=True)))


def _wilson_interval(successes, trials, z=1.959963984540054):
    rate = successes / trials
    z2 = z * z
    denom = 1 + z2 / trials
    center = (rate + z2 / (2 * trials)) / denom
    half = z * math.sqrt(rate * (1 - rate) / trials + z2 / (4 * trials**2)) / denom
    return max(0.0, center - half), min(1.0, center + half)


def _estimates(result):
    return [[item[k] for item in result["items"]] for k in ("a","b")] + [result["thetas"]]


def run_n4():
    mat = [list(map(int, row.values())) for row in _read("data/irt_sim_2000x60.csv")]
    items = [(float(r["a_true"]),float(r["b_true"])) for r in _read("data/irt_true_params_60.csv")]
    simulated, theta = simulate_2pl_responses(2000, items, seed=SEED)
    assert mat == simulated and len(items) == 60
    lines = ["|S × q|RMSE a|RMSE b|RMSE θ|Số vòng EM|Hội tụ|", "|---|---:|---:|---:|---:|---|"]
    for size in (500,1000,2000):
        result = estimate_2pl_em(mat[:size])
        truth = [*zip(*items), theta[:size]]
        values = "|".join(f"{_rmse(a,b):.7f}" for a,b in zip(_estimates(result),truth))
        lines.append(f"|{size} × 60|{values}|{result['iterations']}|{result['converged']}|")
    times = []
    for _ in range(30):
        start = time.perf_counter()
        estimate_2pl_em(mat)
        times.append(time.perf_counter()-start)
    median, iqr = _median_iqr(times)
    lines += ["", f"EM toàn bộ dữ liệu, 30 lần. Trung vị {median:.4f} s, IQR {iqr:.4f} s.",
              "", "Đối chứng MAP cùng lưới và dung sai hội tụ 1e-7. Ngưỡng tuyệt đối 0,001.",
              "", "|Lưới|Tham số|RMSE|Sai lệch lớn nhất|Đạt|", "|---|---|---:|---:|---|"]
    for rule, prefix in [("gh21","mirt"),("normal61","standard")]:
        path = Path("benchmarks") / (prefix+"_items_output.csv")
        if not path.exists():
            lines.append(f"|{rule}|Chưa chạy R|—|—|—|")
            continue
        ref = _read(path)
        targets = [[float(row[k+"_mirt"]) for row in ref] for k in ("a","b")]
        targets.append([float(row["theta_mirt"]) for row in _read(f"benchmarks/{prefix}_thetas_output.csv")])
        model = result if rule == "gh21" else estimate_2pl_em(mat,quadrature=rule)
        for k, x, y in zip(("a","b","θ"),_estimates(model),targets):
            error = max(abs(a-b) for a,b in zip(x,y,strict=True))
            lines.append(f"|{rule}|{k}|{_rmse(x,y):.9f}|{error:.9f}|{error < 0.001}|")
    return lines


def main():
    lines = ["# Thực nghiệm hệ thống khảo thí · seed 42", "", "## N1. Sinh đề theo ma trận và chấm phiếu", "",
             run_n1(), "", "## N2. 100.000 mẫu cho mỗi bộ sinh và mỗi q", "",
             "Fisher–Yates q = 8 gộp 3 hoán vị liên tiếp để tần suất kỳ vọng đạt ít nhất 5. MPP q = 2 có một kết quả. Kiểm định không bác bỏ giả thuyết đều không phải là chứng minh bộ sinh đều.",
             "", *run_n2(), "", "## N3. Kích thước mã (giới hạn tìm kiếm 60 mã)", "",
             "|q|d|GV|Tìm được|Singleton|","|---:|---:|---:|---:|---:|"]
    for r in run_n3():
        lines.append(f"|{r['q']}|{r['d']}|{r['gv']}|{r['found']}|{r['singleton']}|")
    lines += ["", "## N4. IRT 2PL", "", *run_n4(), "", "## Mở rộng", ""]
    milp = assemble_parallel_exams_milp(generate_question_bank(200, seed=SEED), 2,
            {("Tổ hợp & Hoán vị","Nhận biết"):2, ("Lý thuyết Đồ thị","Thông hiểu"):2})
    fpr = evaluate_false_positive_rate(rows=4,cols=5,num_items=40,alpha=0.01,trials=1000,seed=SEED)
    fwer_low, fwer_high = _wilson_interval(fpr["false_positive_rooms"], fpr["trials"])
    lines += [f"- {milp['solver']}, sai lệch TIF tối đa {milp['upper_bound']}.",
              f"- Wollack, {fpr['trials']} phòng mô phỏng 4 × 5, FPR theo cặp {fpr['edge_fpr']}, FWER {fpr['family_wise_error_rate']} (95% Wilson CI [{fwer_low:.4f}, {fwer_high:.4f}], mức danh nghĩa α=0.01)."]
    Path("benchmarks/EXPERIMENT_SUMMARY.md").write_text("\n".join(lines)+"\n", encoding="utf8")


if __name__ == "__main__":
    with tempfile.TemporaryDirectory() as directory:
        os.environ["EXAMGEN_DB"] = str(Path(directory)/"bench.sqlite3")
        main()
