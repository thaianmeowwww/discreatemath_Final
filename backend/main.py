from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import Response

from backend.schemas import (
    AnalyzeIRTRequest,
    GenerateExamRequest,
    QuestionsImportRequest,
    SeatingRequest,
)
from backend.services.pdf_exporter import export_exam_codes_pdf
from core.collusion import detect_collusion_pairs
from core.irt import estimate_2pl_em
from core.permutations import generate_deranged_codes
from core.question_generator import generate_parameterized_question
from core.seating import solve_balanced_dsatur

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


@app.post("/api/v1/questions/import")
def api_import_questions(req: QuestionsImportRequest):
    if not req.questions and req.generate_param_count == 0:
        raise HTTPException(status_code=400, detail="Cần cung cấp danh sách câu hỏi hoặc số câu tham số hóa.")

    param_items = [
        generate_parameterized_question(3 + (i % 6))
        for i in range(req.generate_param_count)
    ]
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
        return generate_deranged_codes(req.num_questions, req.num_codes, req.seed)
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))


@app.post("/api/seating/optimize")
@app.post("/api/v1/seating/optimize")
def api_optimize_seating(req: SeatingRequest):
    try:
        broken_set = {(r, c) for r, c in req.broken_seats}
        active_seats = sum(
            1
            for r in range(req.rows)
            for c in range(req.cols)
            if (r, c) not in broken_set
        )
        if active_seats == 0:
            raise ValueError("Phòng thi có 0 ghế hoạt động (R7: không thể xếp chỗ).")
        return solve_balanced_dsatur(req.rows, req.cols, broken_set, req.num_codes, req.radius)
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))


@app.post("/api/exams/export-pdf")
@app.post("/api/v1/exams/export-pdf")
def api_export_pdf(req: GenerateExamRequest):
    try:
        data = generate_deranged_codes(req.num_questions, req.num_codes, req.seed)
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
        return {
            "irt": irt_result,
            "collusion_flags": collusion_pairs,
        }
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))
