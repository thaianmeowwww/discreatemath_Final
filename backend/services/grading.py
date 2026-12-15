"""Grade against immutable form keys, then restore canonical item order for IRT."""
import csv
from functools import lru_cache

from backend.schemas import AnalyzeIRTRequest
from backend.services.exams import DATA, load_exam
from core.collusion import detect_collusion_pairs
from core.irt import estimate_2pl_em


def normalize(code: str) -> str:
    return code.strip().upper().replace("Ã", "A").replace(" ", "").removeprefix("MA")


@lru_cache(maxsize=1)
def _sample_forms() -> dict:
    with (DATA / "sample_keys.csv").open(encoding="utf-8-sig") as stream:
        rows = list(csv.DictReader(stream))
    return {normalize(row["exam_code"]): {
        "answer_key": [row[f"q{i}"] for i in range(1, len(row))],
        "order": list(range(1, len(row))),
    } for row in rows}


@lru_cache(maxsize=1)
def _sample_responses() -> dict[str, tuple[str, list[str]]]:
    with (DATA / "responses_1000.csv").open(encoding="utf-8-sig") as stream:
        return {
            row["student_id"]: (normalize(row["exam_code"]), [row[f"q{i}"] for i in range(1, 21)])
            for row in csv.DictReader(stream)
        }


def _require_sample(student: str, code: str, answers: list[str]) -> None:
    if _sample_responses().get(student) != (normalize(code), answers):
        raise ValueError("Phiếu ngoài dữ liệu mẫu phải có exam_id để chấm đúng khóa.")


def _forms(exam_id: str | None) -> dict:
    if exam_id is None:
        return _sample_forms()
    return {normalize(c["code_id"]): c for c in load_exam(exam_id)["codes"]}


def _grade(answers: list[str], form: dict) -> tuple[list[int], list[str], list[str]]:
    key = form["answer_key"]
    if len(answers) != len(key):
        raise ValueError("Phiếu không đủ hoặc thừa câu.")
    bits = [0] * len(key)
    canonical = [""] * len(key)
    correct = [""] * len(key)
    for i, pos in enumerate(form["order"]):
        order = form["items"][i]["option_order"] if "items" in form else [0, 1, 2, 3]
        answer = answers[i].strip().upper()
        correct[pos-1] = "ABCD"[order["ABCD".index(key[i])]]
        if not answer:
            continue
        if answer not in list("ABCD"[:len(order)]):
            raise ValueError(f"Đáp án câu {i+1} không hợp lệ.")
        bits[pos-1] = int(answer == key[i])
        canonical[pos-1] = "ABCD"[order["ABCD".index(answer)]]
    return bits, canonical, correct


def grade_rows(rows: list[dict], exam_id: str | None) -> list[dict]:
    forms = _forms(exam_id)
    results = []
    seen: set[str] = set()
    for line, row in enumerate(rows, start=2):
        student = (row.get("student_id") or "").strip()
        code = (row.get("exam_code") or "").strip()
        if (row.get("exam_id") or "").strip() != (exam_id or ""):
            raise ValueError(f"Dòng {line} ({student}): exam_id thiếu hoặc không khớp kỳ thi đã chọn.")
        form = forms.get(normalize(code))
        if not student or student in seen or form is None:
            raise ValueError(f"SBD trống, trùng hoặc mã đề không hợp lệ: {student} / {code}")
        seen.add(student)
        cols = [f"q{i}" for i in range(1, len(form["order"]) + 1)]
        if {k for k in row if k.startswith("q")} != set(cols):
            raise ValueError("Các cột câu hỏi không khớp với mã đề.")
        answers = [row[c] for c in cols]
        if exam_id is None:
            _require_sample(student, code, answers)
        try:
            bits, canonical, key = _grade(answers, form)
        except ValueError as exc:
            raise ValueError(f"Dòng {line} ({student}): {exc}") from exc
        results.append({"student_id": student, "exam_code": code, "room_id": row.get("room_id", ""),
                        "answers": answers, "binary_responses": bits, "correct_count": sum(bits),
                        "canonical_answers": canonical, "canonical_key": key,
                        "score": round(10 * sum(bits) / len(bits), 2)})
    return results


def fit_response_matrix(matrix: list[list[int]]) -> dict:
    if not matrix or not matrix[0] or any(len(row) != len(matrix[0]) for row in matrix):
        raise ValueError("Ma trận phải có dữ liệu và mọi phiếu phải có cùng số câu.")
    if any(value not in (0, 1) for row in matrix for value in row):
        raise ValueError("Ma trận chỉ nhận 0 hoặc 1.")
    if len(matrix) < 2 or len(matrix[0]) < 2 or any(min(col) == max(col) for col in zip(*matrix)):
        return {"irt": None, "irt_reason": "Cần ít nhất hai thí sinh, hai câu và cả đáp án đúng lẫn sai ở mỗi câu để ước lượng IRT 2PL."}
    return {"irt": estimate_2pl_em(matrix)}


def analyze(req: AnalyzeIRTRequest) -> dict:
    matrix = req.response_matrix
    students = [s.model_dump() for s in req.students or []]
    if students and len(students) != len(matrix):
        raise ValueError("Số thí sinh không khớp ma trận.")
    if req.exam_id is not None and not students:
        raise ValueError("Cần danh sách phiếu cho kỳ thi đã chọn.")
    forms = _forms(req.exam_id)
    for row, student in zip(matrix, students):
        code = student["exam_code"]
        if student["exam_id"] != req.exam_id:
            raise ValueError(f"Phiếu {student['id']} có exam_id thiếu hoặc không khớp kỳ thi đã chọn.")
        if code is None and req.exam_id is None:
            continue
        form = forms.get(normalize(code or ""))
        if form is None:
            raise ValueError("Mã đề không tồn tại.")
        if req.exam_id is None:
            _require_sample(student["id"], code, student["answers"])
        bits, answers, key = _grade(student["answers"], form)
        if row != bits:
            raise ValueError("Ma trận không khớp kết quả chấm theo khóa.")
        student.update(answers=answers, key=key)
    flags = detect_collusion_pairs(students, z_threshold=req.z_threshold)
    return {**fit_response_matrix(matrix), "collusion_flags": flags}
