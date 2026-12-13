"""
Sinh bộ dữ liệu thực nghiệm tái lập (seed = 42) đáp ứng mục N1:
- data/questions_3000.csv: 3.000 câu hỏi (gồm câu trắc nghiệm & câu tham số hóa F6)
- data/responses_500.csv: 500 phiếu chấm mẫu kèm mã đề & đáp án đúng
"""

import csv
import os
import random
import sys

sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), "..")))
from core.question_generator import generate_question_bank


def main() -> None:
    os.makedirs("data", exist_ok=True)
    bank = generate_question_bank(total=3000, seed=42)

    q_path = os.path.join("data", "questions_3000.csv")
    with open(q_path, "w", newline="", encoding="utf-8-sig") as f:
        writer = csv.writer(f)
        writer.writerow(["id", "topic", "level", "content", "opt_a", "opt_b", "opt_c", "opt_d", "answer", "a_param", "b_param"])
        for q in bank:
            writer.writerow([
                q["id"],
                q["topic"],
                q["level"],
                q["content"],
                q["options"][0],
                q["options"][1],
                q["options"][2],
                q["options"][3],
                q["answer"],
                q["a_param"],
                q["b_param"],
            ])

    rng = random.Random(42)
    r_path = os.path.join("data", "responses_500.csv")
    num_q_exam = 20
    key = [rng.choice(["A", "B", "C", "D"]) for _ in range(num_q_exam)]
    with open(r_path, "w", newline="", encoding="utf-8-sig") as f:
        writer = csv.writer(f)
        writer.writerow(["student_id", "exam_code", "room_id", "theta_true"] + [f"q{i}" for i in range(1, num_q_exam + 1)])
        for idx in range(1, 501):
            theta = round(rng.gauss(0.0, 1.0), 3)
            code = f"MA{101 + (idx % 6)}"
            room = f"P0{1 + (idx % 5)}"
            answers = []
            for k in key:
                p_correct = 1.0 / (1.0 + pow(2.718281828, -1.2 * theta))
                if rng.random() < p_correct:
                    answers.append(k)
                else:
                    answers.append(rng.choice([c for c in ["A", "B", "C", "D"] if c != k]))
            writer.writerow([f"SV{idx:04d}", code, room, theta] + answers)

    print(f"Đã sinh {len(bank)} câu hỏi tại {q_path} và 500 phiếu mẫu tại {r_path}.")


if __name__ == "__main__":
    main()
