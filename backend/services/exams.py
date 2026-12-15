"""Store imports separately from the seed CSV. Generated exams are immutable."""
import csv
import hashlib
import json
import os
import random
import secrets
import sqlite3
from collections.abc import Callable
from contextlib import closing
from functools import lru_cache, partial
from pathlib import Path

from backend.schemas import GenerateExamRequest, QuestionItem, QuestionsImportRequest
from core.permutations import generate_deranged_codes
from core.question_generator import (
    generate_kings_coloring_question,
    generate_parameterized_question,
    generate_singleton_bound_question,
)

ROOT = Path(__file__).resolve().parents[2]
DATA = ROOT / "data"


def _database() -> sqlite3.Connection:
    path = Path(os.environ.get("EXAMGEN_DB", ROOT / "var" / "examgen.sqlite3"))
    path.parent.mkdir(parents=True, exist_ok=True)
    db = sqlite3.connect(path, timeout=10)
    db.execute("CREATE TABLE IF NOT EXISTS imports (id TEXT PRIMARY KEY, payload TEXT NOT NULL)")
    db.execute("CREATE TABLE IF NOT EXISTS exams (id TEXT PRIMARY KEY, payload TEXT NOT NULL)")
    return db


def csv_question(row: dict) -> QuestionItem:
    opts = [row.get("opt_" + c, "") for c in "abcd"]
    while opts and not opts[-1]:
        opts.pop()
    return QuestionItem.model_validate({
        **row, "options": opts, "a_param": row.get("a_param") or 1,
        "b_param": row.get("b_param") or 0,
    })


@lru_cache(maxsize=1)
def _seed_bank() -> dict[str, QuestionItem]:
    with (DATA / "questions_3000.csv").open(encoding="utf-8-sig", newline="") as stream:
        items = [csv_question(row) for row in csv.DictReader(stream)]
    indexed = {q.id: q for q in items}
    if len(indexed) != len(items):
        raise ValueError("ID trùng trong ngân hàng ban đầu.")
    return indexed


def load_bank(scope: str = "all") -> list[QuestionItem]:
    if scope == "seed":
        return list(_seed_bank().values())
    with closing(_database()) as db:
        extra = [QuestionItem.model_validate_json(raw) for raw, in db.execute(
            "SELECT payload FROM imports ORDER BY rowid"
        )]
    return extra if scope == "imported" else [*_seed_bank().values(), *extra]


def public_question(q: QuestionItem) -> dict:
    return {**q.model_dump(), "mode": "abcd", "answer": "ABCD".index(q.answer), "answerLetter": q.answer}


def import_questions(req: QuestionsImportRequest) -> dict:
    if not req.questions and not req.generate_param_count:
        raise ValueError("Chưa có câu hỏi.")
    generated = []
    rng = random.Random(req.seed)
    templates: list[tuple[str, Callable[[], dict]]] = [
        *((f"D-{n}", partial(generate_parameterized_question, n)) for n in range(3, 13)),
        *((f"G-{r}", partial(generate_kings_coloring_question, r)) for r in range(1, 6)),
        *((f"S-{q}-{d}", partial(generate_singleton_bound_question, q, d))
          for q in range(2, 13) for d in range(2, q + 1)),
    ]
    for template_id, build in rng.sample(templates, req.generate_param_count):
        item = build()
        random.Random(template_id).shuffle(item["options"])
        generated.append(QuestionItem(
            id=f"PARAM-{template_id}", topic=item["topic"], level=item["level"],
            content=item["statement"], options=item["options"],
            answer="ABCD"[item["options"].index(item["answer"])],
        ))
    topics: dict[str, int] = {}
    added = 0
    seen: set[str] = set()
    with closing(_database()) as db, db:
        db.execute("BEGIN IMMEDIATE")
        for q in req.questions + generated:
            if q.id in seen:
                raise ValueError(f"ID lặp trong tệp: {q.id}")
            seen.add(q.id)
            topics[q.topic] = topics.get(q.topic, 0) + 1
            old = _seed_bank().get(q.id)
            if old is None:
                row = db.execute("SELECT payload FROM imports WHERE id=?", (q.id,)).fetchone()
                old = QuestionItem.model_validate_json(row[0]) if row else None
            if old is not None and old != q:
                raise ValueError(f"ID {q.id} đã có nội dung khác.")
            if old is None:
                db.execute("INSERT INTO imports VALUES (?,?)", (q.id, q.model_dump_json()))
                added += 1
    return {
        "imported_count": len(req.questions), "added_count": added, "topic_summary": topics,
        "parameterized_count": len(generated),
        "parameterized_questions": [
            {**q.model_dump(), "statement": q.content, "answer_letter": q.answer,
             "answer": q.options["ABCD".index(q.answer)], "verified_answer": q.options["ABCD".index(q.answer)]}
            for q in generated
        ],
    }


def _select(req: GenerateExamRequest, rng: random.Random) -> list[QuestionItem]:
    bank = load_bank(req.bank_scope)
    if req.question_ids is not None:
        if req.matrix_cells is not None or len(set(req.question_ids)) != req.num_questions or len(req.question_ids) != req.num_questions:
            raise ValueError("Danh sách ID phải có đúng số câu, không trùng và không đi kèm ma trận.")
        indexed = {q.id: q for q in bank}
        missing = [question_id for question_id in req.question_ids if question_id not in indexed]
        if missing:
            raise ValueError(f"Không tìm thấy câu hỏi {missing[0]} trong ngân hàng đã chọn.")
        return [indexed[question_id] for question_id in req.question_ids]
    if not req.matrix_cells:
        return rng.sample(bank, req.num_questions)
    if sum(c.count for c in req.matrix_cells) != req.num_questions:
        raise ValueError("Tổng số câu trong ma trận không khớp num_questions.")
    selected: list[QuestionItem] = []
    cells: set[tuple[str, str]] = set()
    for c in req.matrix_cells:
        key = (c.topic, c.level)
        if key in cells:
            raise ValueError("Ma trận có ô lặp.")
        cells.add(key)
        pool = [q for q in bank if (q.topic, q.level) == key]
        if len(pool) < c.count:
            raise ValueError(f"Không đủ câu ở ô {key}. Cần {c.count}, có {len(pool)}.")
        selected.extend(rng.sample(pool, c.count))
    return selected


def generate_exam(req: GenerateExamRequest) -> dict:
    seed = req.seed if req.seed is not None else secrets.randbits(53)
    data = generate_deranged_codes(req.num_questions, req.num_codes, seed, req.min_distance)
    rng = random.Random(seed)
    questions = _select(req, rng)
    for code in data["codes"]:
        items, key = [], []
        for pos, source in enumerate(code["order"], start=1):
            q = questions[source-1]
            indices = list(range(len(q.options)))
            rng.shuffle(indices)
            key.append("ABCD"[indices.index("ABCD".index(q.answer))])
            items.append({"newPos": pos, "origPos": source, "id": q.id,
                          "topic": q.topic, "level": q.level, "content": q.content,
                          "option_order": indices, "shuffledOptions": [q.options[j] for j in indices]})
        code.update(items=items, answer_key=key)
    data.update(subject_name=req.subject_name, exam_title=req.exam_title, seed=seed)
    if req.exam_date is not None:
        data["exam_date"] = req.exam_date.isoformat()
    if req.duration_minutes is not None:
        data["duration_minutes"] = req.duration_minutes
    payload = json.dumps(data, ensure_ascii=False, separators=(",", ":"))
    exam_id = hashlib.sha256(payload.encode()).hexdigest()
    with closing(_database()) as db, db:
        db.execute("INSERT OR IGNORE INTO exams VALUES (?,?)", (exam_id, payload))
    return {**data, "exam_id": exam_id}


def load_exam(exam_id: str) -> dict:
    with closing(_database()) as db:
        row = db.execute("SELECT payload FROM exams WHERE id=?", (exam_id,)).fetchone()
    if row is None:
        raise ValueError("Không tìm thấy kỳ thi.")
    return {**json.loads(row[0]), "exam_id": exam_id}
