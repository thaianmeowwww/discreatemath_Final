import csv
from pathlib import Path

from fastapi import FastAPI, HTTPException, Query
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import Response

from backend.schemas import (
    AnalyzeIRTRequest,
    GenerateExamRequest,
    ParallelAssemblyRequest,
    QuestionsImportRequest,
    SeatingRequest,
)
from backend.services.pdf_exporter import export_exam_codes_pdf
from core.collusion import detect_collusion_pairs
from core.irt import estimate_2pl_em
from core.milp_assembly import assemble_parallel_exams_milp
from core.permutations import generate_deranged_codes
from core.question_generator import generate_parameterized_question, generate_question_bank
from core.seating import solve_balanced_dsatur

DATA_DIR = Path(__file__).resolve().parent.parent / "data"

app = FastAPI(
    title="VJU ExamGen API",
    description="Hệ thống sinh đề thi hoán vị, xếp chỗ chống gian lận & phân tích 2PL-IRT (Đề tài 17)",
    version="1.0.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.get("/api/health")
@app.get("/api/v1/health")
def health_check():
    return {"status": "ok", "service": "VJU ExamGen Backend", "core_pure_python": True}


@app.get("/api/v1/questions/bank")
def api_get_question_bank(limit: int = Query(default=3000, ge=1, le=5000)):
    csv_path = DATA_DIR / "questions_3000.csv"
    if not csv_path.exists():
        raise HTTPException(status_code=404, detail="Không tìm thấy data/questions_3000.csv.")

    questions = []
    with open(csv_path, "r", encoding="utf-8-sig", newline="") as f:
        reader = csv.DictReader(f)
        for idx, row in enumerate(reader):
            if idx >= limit:
                break
            ans_letter = str(row.get("answer", "A")).strip().upper()
            ans_idx = {"A": 0, "B": 1, "C": 2, "D": 3}.get(ans_letter, 0)
            questions.append({
                "id": row.get("id", f"Q{idx + 1:04d}"),
                "topic": row.get("topic", "Tổng hợp"),
                "level": row.get("level", "Thông hiểu"),
                "mode": "abcd",
                "content": row.get("content", ""),
                "options": [row.get("opt_a", ""), row.get("opt_b", ""), row.get("opt_c", ""), row.get("opt_d", "")],
                "answer": ans_idx,
                "answerLetter": ans_letter,
                "a_param": float(row.get("a_param", 1.0)),
                "b_param": float(row.get("b_param", 0.0)),
            })
    return {"total": len(questions), "questions": questions}


@app.get("/api/v1/grading/sample-responses")
def api_get_sample_responses(limit: int = Query(default=500, ge=1, le=2000)):
    csv_path = DATA_DIR / "responses_1000.csv"
    if not csv_path.exists():
        raise HTTPException(status_code=404, detail="Không tìm thấy data/responses_1000.csv.")

    with open(csv_path, "r", encoding="utf-8-sig", newline="") as f:
        reader = csv.DictReader(f)
        q_cols = [c for c in (reader.fieldnames or []) if c.startswith("q")]
        raw_rows = [row for idx, row in enumerate(reader) if idx < limit]

    inferred_key: dict[str, str] = {}
    if raw_rows and q_cols and str(raw_rows[0][q_cols[0]]).strip() not in ("0", "1"):
        high_ability = [r for r in raw_rows if float(r.get("theta_true", 0.0)) >= 0.5] or raw_rows
        for col in q_cols:
            freq: dict[str, int] = {}
            for r in high_ability:
                v = str(r[col]).strip().upper()
                freq[v] = freq.get(v, 0) + 1
            inferred_key[col] = max(freq, key=lambda k: freq[k])

    rows = []
    for idx, row in enumerate(raw_rows):
        raw_answers = [str(row[c]).strip().upper() for c in q_cols]
        binary = (
            [1 if str(row[c]).strip().upper() == inferred_key[c] else 0 for c in q_cols]
            if inferred_key
            else [int(row[c]) for c in q_cols]
        )
        rows.append({
            "student_id": row.get("student_id", f"SV{idx + 1:04d}"),
            "exam_code": row.get("exam_code", "101"),
            "room_id": row.get("room_id", "P01"),
            "answers": raw_answers,
            "binary_responses": binary,
        })
    return {"total": len(rows), "num_items": len(q_cols) if rows else 0, "responses": rows}


@app.post("/api/v1/questions/import")
def api_import_questions(req: QuestionsImportRequest):
    if not req.questions and req.generate_param_count == 0:
        raise HTTPException(status_code=400, detail="Cần cung cấp danh sách câu hỏi hoặc số câu tham số hóa.")
    param_items = [generate_parameterized_question(3 + (i % 6)) for i in range(req.generate_param_count)]
    by_topic: dict[str, int] = {}
    for q in req.questions:
        by_topic[q.topic] = by_topic.get(q.topic, 0) + 1
    return {
        "imported_count": len(req.questions),
        "parameterized_count": len(param_items),
        "topic_summary": by_topic,
        "parameterized_questions": param_items,
    }


@app.post("/api/exams/generate")
@app.post("/api/v1/exams/generate")
def api_generate_exams(req: GenerateExamRequest):
    try:
        return generate_deranged_codes(req.num_questions, req.num_codes, req.seed, min_distance=req.min_distance)
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))


@app.post("/api/v1/exams/assemble-parallel")
def api_assemble_parallel_exams(req: ParallelAssemblyRequest):
    try:
        bank = generate_question_bank(total=req.pool_limit, seed=42)
        matrix_spec = {(c.topic, c.level): c.count for c in req.matrix_cells}
        return assemble_parallel_exams_milp(
            item_pool=bank,
            num_forms=req.num_forms,
            matrix_spec=matrix_spec,
            theta_grid=req.theta_grid,
            target_tif=req.target_tif,
        )
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))


@app.post("/api/seating/optimize")
@app.post("/api/v1/seating/optimize")
def api_optimize_seating(req: SeatingRequest):
    try:
        broken_set = {(r, c) for r, c in req.broken_seats}
        active_seats = sum(1 for r in range(req.rows) for c in range(req.cols) if (r, c) not in broken_set)
        if active_seats == 0:
            raise ValueError("Phòng thi có 0 ghế hoạt động (R7: không thể xếp chỗ).")
        return solve_balanced_dsatur(req.rows, req.cols, broken_set, req.num_codes, req.radius)
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))


@app.post("/api/exams/export-pdf")
@app.post("/api/v1/exams/export-pdf")
def api_export_pdf(req: GenerateExamRequest):
    try:
        data = generate_deranged_codes(req.num_questions, req.num_codes, req.seed, min_distance=req.min_distance)
        pdf_bytes = export_exam_codes_pdf(data)
        return Response(
            content=pdf_bytes,
            media_type="application/pdf",
            headers={"Content-Disposition": "attachment; filename=ExamGen_VJU_MaDe.pdf"},
        )
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))


@app.post("/api/v1/grading/analyze-irt")
def api_analyze_irt(req: AnalyzeIRTRequest):
    try:
        irt_result = estimate_2pl_em(req.response_matrix)
        collusion_pairs = []
        if req.students:
            student_dicts = [s.model_dump() for s in req.students]
            collusion_pairs = detect_collusion_pairs(student_dicts, z_threshold=req.z_threshold)
        return {"irt": irt_result, "collusion_flags": collusion_pairs}
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))
