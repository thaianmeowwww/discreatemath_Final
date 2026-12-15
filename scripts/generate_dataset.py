"""
Sinh bộ dữ liệu thực nghiệm tái lập (SEED = 42) đáp ứng N1 và N4:
- data/questions_3000.csv: 3.000 câu hỏi (gồm câu trắc nghiệm & câu tham số hóa F6)
- data/responses_1000.csv: 1.000 phiếu chấm mẫu kèm mã đề & đáp án A/B/C/D
- data/irt_sim_2000x60.csv & data/irt_true_params_60.csv: dữ liệu mô phỏng 2.000 thí sinh x 60 câu (N4)
"""

import csv
import math
import os
import random
import sys
from pathlib import Path

BASE_DIR = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(BASE_DIR))

from core.irt import simulate_2pl_responses
from core.question_generator import generate_question_bank


def generate_dataset(data_dir: Path) -> None:
    data_dir.mkdir(parents=True, exist_ok=True)

    # 1. Sinh 3.000 câu hỏi (N1 + F6)
    bank = generate_question_bank(total=3000, seed=42)
    q_path = data_dir / "questions_3000.csv"
    with open(q_path, "w", newline="", encoding="utf-8-sig") as f:
        writer = csv.writer(f)
        writer.writerow([
            "id", "topic", "level", "content",
            "opt_a", "opt_b", "opt_c", "opt_d",
            "answer", "a_param", "b_param"
        ])
        for q in bank:
            writer.writerow([
                q["id"], q["topic"], q["level"], q["content"],
                q["options"][0], q["options"][1], q["options"][2], q["options"][3],
                q["answer"], q["a_param"], q["b_param"],
            ])

    # 2. Sinh 1.000 phiếu chấm mẫu (N1)
    rng = random.Random(42)
    r_path = data_dir / "responses_1000.csv"
    num_q_exam = 20
    num_responses = 1000
    key = [rng.choice(["A", "B", "C", "D"]) for _ in range(num_q_exam)]

    with open(data_dir / "sample_keys.csv", "w", newline="", encoding="utf-8") as stream:
        writer = csv.writer(stream)
        writer.writerow(["exam_code"] + [f"q{i}" for i in range(1, num_q_exam + 1)])
        for code_index in range(101, 107):
            writer.writerow([f"MA{code_index}", *key])

    with open(r_path, "w", newline="", encoding="utf-8-sig") as f:
        writer = csv.writer(f)
        writer.writerow(["student_id", "exam_code", "room_id", "theta_true"] + [f"q{i}" for i in range(1, num_q_exam + 1)])
        for idx in range(1, num_responses + 1):
            theta = round(rng.gauss(0.0, 1.0), 3)
            code = f"MA{101 + (idx % 6)}"
            room = f"P0{1 + (idx % 5)}"
            answers = [
                k if rng.random() < (1.0 / (1.0 + math.exp(-1.2 * theta)))
                else rng.choice([c for c in ["A", "B", "C", "D"] if c != k])
                for k in key
            ]
            writer.writerow([f"SV{idx:04d}", code, room, theta] + answers)

    # 3. N4: 2.000 thí sinh x 60 câu hỏi
    rng_irt = random.Random(42)
    true_items = [
        (round(math.exp(rng_irt.gauss(0.0, 0.3)), 4), round(rng_irt.gauss(0.0, 1.0), 4))
        for _ in range(60)
    ]
    mat_2000, _ = simulate_2pl_responses(num_students=2000, items=true_items, seed=42)

    sim_path = data_dir / "irt_sim_2000x60.csv"
    with open(sim_path, "w", newline="", encoding="utf-8") as f:
        writer = csv.writer(f)
        writer.writerow([f"I{i}" for i in range(1, 61)])
        writer.writerows(mat_2000)

    true_path = data_dir / "irt_true_params_60.csv"
    with open(true_path, "w", newline="", encoding="utf-8") as f:
        writer = csv.writer(f)
        writer.writerow(["item_index", "a_true", "b_true"])
        for idx, (a, b) in enumerate(true_items, start=1):
            writer.writerow([idx, a, b])

    print(f"Đã sinh 3.000 câu ({q_path}), {num_responses} phiếu ({r_path}) và 2.000x60 IRT ({sim_path}).")


if __name__ == "__main__":
    generate_dataset(BASE_DIR / "data")