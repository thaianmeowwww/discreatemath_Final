from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import Response

from backend.schemas import GenerateExamRequest, SeatingRequest
from backend.services.pdf_exporter import export_exam_codes_pdf
from core.permutations import generate_deranged_codes
from core.seating import solve_balanced_dsatur

app = FastAPI(
    title="VJU ExamGen API",
    description="Hệ thống sinh đề thi hoán vị & xếp chỗ chống gian lận (Đề tài 17 - Toán rời rạc)",
    version="1.0.0",
)

# Cho phép Frontend (localhost:5173 và Netlify) gọi API
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.get("/api/health")
def health_check():
    return {"status": "ok", "service": "VJU ExamGen Backend", "core_pure_python": True}

@app.post("/api/exams/generate")
def api_generate_exams(req: GenerateExamRequest):
    try:
        return generate_deranged_codes(req.num_questions, req.num_codes, req.seed)
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))

@app.post("/api/seating/optimize")
def api_optimize_seating(req: SeatingRequest):
    try:
        broken_set = {(r, c) for r, c in req.broken_seats}
        return solve_balanced_dsatur(req.rows, req.cols, broken_set, req.num_codes, req.radius)
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))

@app.post("/api/exams/export-pdf")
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