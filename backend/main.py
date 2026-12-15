import csv
import io
import itertools
import random
import secrets
from typing import Literal

from fastapi import FastAPI, HTTPException, Path, Query, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import Response
from pydantic import BaseModel, ValidationError
from starlette.concurrency import run_in_threadpool
from starlette.datastructures import UploadFile
from scipy.stats import chisquare

from backend.schemas import (
    AnalyzeIRTRequest, ExamReference, GenerateExamRequest, ParallelAssemblyRequest,
    QuestionsImportRequest, SeatingRequest, WollackAnalysisRequest,
)
from backend.services.exams import (
    DATA, csv_question, generate_exam, import_questions, load_bank, load_exam, public_question,
)
from backend.services.grading import analyze, fit_response_matrix, grade_rows
from backend.services.pdf_exporter import export_exam_codes_pdf
from core.collusion import detect_collusion_wollack_irt
from core.milp_assembly import assemble_parallel_exams_milp
from core.permutations import martinez_derangement
from core.seating import solve_balanced_dsatur

app = FastAPI(
    title="API hệ thống tạo và kiểm soát chất lượng khảo thí",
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
    return {"status": "ok", "service": "Dịch vụ khảo thí VJU", "core_pure_python": True}


@app.get("/api/v1/experiments/permutation-uniformity")
def api_permutation_uniformity(
    samples: int = Query(default=9000, ge=45, le=100_000),
    seed: int | None = Query(default=None, ge=0, le=(1 << 53) - 1),
):
    """Sample the implemented q=4 MPP derangement generator and run Pearson's test."""
    q = 4
    states = [
        p for p in itertools.permutations(range(1, q + 1))
        if all(value != p[i] for i, value in enumerate(range(1, q + 1)))
    ]
    if samples / len(states) < 5:
        raise ValueError("Cần ít nhất 5 mẫu kỳ vọng trên mỗi trạng thái để dùng kiểm định chi-bình phương.")

    actual_seed = seed if seed is not None else secrets.randbits(53)
    rng = random.Random(actual_seed)
    counts = {state: 0 for state in states}
    for _ in range(samples):
        result = tuple(martinez_derangement(list(range(1, q + 1)), seed=rng.getrandbits(64)))
        if result not in counts:
            raise RuntimeError("Bộ sinh MPP trả về trạng thái không phải mất thứ tự.")
        counts[result] += 1

    observed = [counts[state] for state in states]
    statistic, p_value = chisquare(observed)
    return {
        "algorithm": "Martínez–Panholzer–Prodinger",
        "q": q,
        "samples": samples,
        "seed": actual_seed,
        "states": len(states),
        "chi_square": float(statistic),
        "degrees_of_freedom": len(states) - 1,
        "p_value": float(p_value),
        "counts": [
            {"permutation": "".join(map(str, state)), "observed": counts[state]}
            for state in states
        ],
    }


@app.post("/api/v1/collusion/wollack")
def api_wollack_analysis(req: WollackAnalysisRequest):
    try:
        return detect_collusion_wollack_irt(
            [student.model_dump() for student in req.students],
            req.items,
            alpha=req.alpha,
            max_chebyshev_dist=req.max_chebyshev_dist,
            correction=req.correction,
        )
    except ValueError as exc:
        raise HTTPException(400, str(exc)) from exc


@app.get("/api/v1/questions/bank")
def api_get_question_bank(
    limit: int = Query(default=3000, ge=1, le=5000),
    offset: int = Query(default=0, ge=0),
    scope: Literal["all", "seed", "imported"] = "all",
):
    bank = load_bank(scope)
    questions = [public_question(q) for q in bank[offset:offset + limit]]
    return {"total": len(questions), "available": len(bank), "questions": questions}


@app.get("/api/v1/grading/sample-responses")
def api_get_sample_responses(limit: int = Query(default=500, ge=1, le=2000)):
    with (DATA / "responses_1000.csv").open(encoding="utf-8-sig", newline="") as stream:
        rows = list(itertools.islice(csv.DictReader(stream), limit))
    responses = grade_rows(rows, None)
    return {"total": len(responses), "num_items": len(responses[0]["answers"]) if responses else 0,
            "responses": responses}


async def _read_csv(request: Request) -> tuple[list[dict], str | None]:
    async with request.form(max_files=1, max_fields=2) as form:
        file = form.get("file")
        if not isinstance(file, UploadFile):
            raise ValueError("Thiếu tệp CSV trong trường file.")
        exam_id = form.get("exam_id")
        if exam_id is not None and not isinstance(exam_id, str):
            raise ValueError("exam_id phải là chuỗi.")
        raw = await file.read(10_000_001)
    if len(raw) > 10_000_000:
        raise HTTPException(413, "Tệp CSV vượt quá 10 MB.")
    reader = csv.DictReader(io.StringIO(raw.decode("utf-8-sig"), newline=""), strict=True)
    header = reader.fieldnames or []
    if not header or len(header) != len(set(header)):
        raise ValueError("Tiêu đề trống hoặc lặp cột.")
    rows = list(reader)
    if not rows or any(None in row or None in row.values() for row in rows):
        raise ValueError("CSV rỗng hoặc sai số cột.")
    return rows, exam_id


def _input_schema(model: type[BaseModel]) -> dict:
    schema = model.model_json_schema()
    defs = schema.pop("$defs", {})
    def expand(value):
        if isinstance(value, list):
            return [expand(v) for v in value]
        if not isinstance(value, dict):
            return value
        if "$ref" in value:
            return expand(defs[value["$ref"].split("/")[-1]])
        return {k: expand(v) for k, v in value.items()}

    fields = {"file": {"type": "string", "format": "binary"}}
    if model is AnalyzeIRTRequest:
        fields["exam_id"] = {"type": "string"}
    return {"requestBody": {"required": True, "content": {
        "application/json": {"schema": expand(schema)},
        "multipart/form-data": {"schema": {"type": "object", "required": ["file"], "properties": fields}},
    }}}


@app.post("/api/v1/questions/import", openapi_extra=_input_schema(QuestionsImportRequest))
async def api_import_questions(request: Request):
    try:
        if request.headers.get("content-type", "").startswith("multipart/form-data"):
            rows, _ = await _read_csv(request)
            req = QuestionsImportRequest(questions=[csv_question(row) for row in rows])
        else:
            req = QuestionsImportRequest.model_validate_json(await request.body())
        return await run_in_threadpool(import_questions, req)
    except (ValueError, csv.Error) as exc:
        raise HTTPException(422 if isinstance(exc, ValidationError) else 400, str(exc)[:500]) from exc


@app.post("/api/exams/generate")
@app.post("/api/v1/exams/generate")
def api_generate_exams(req: GenerateExamRequest):
    try:
        return generate_exam(req)
    except ValueError as exc:
        raise HTTPException(400, str(exc)) from exc


@app.get("/api/v1/exams/{exam_id}")
def api_get_exam(exam_id: str = Path(pattern=r"^[a-f0-9]{64}$")):
    try:
        return load_exam(exam_id)
    except ValueError as exc:
        raise HTTPException(404, str(exc)) from exc


@app.post("/api/v1/exams/assemble-parallel")
def api_assemble_parallel_exams(req: ParallelAssemblyRequest):
    try:
        bank = [q.model_dump() for q in load_bank()[:req.pool_limit]]
        matrix_spec = {(c.topic, c.level): c.count for c in req.matrix_cells}
        if len(matrix_spec) != len(req.matrix_cells):
            raise ValueError("Ma trận có ô lặp.")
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
def api_export_pdf(req: ExamReference | GenerateExamRequest):
    try:
        data = load_exam(req.exam_id) if isinstance(req, ExamReference) else generate_exam(req)
        document = req.document if isinstance(req, ExamReference) else "combined"
        return Response(content=export_exam_codes_pdf(data, document), media_type="application/pdf",
                        headers={"Content-Disposition": f"attachment; filename=KhaoThi-{document}.pdf"})
    except ValueError as exc:
        raise HTTPException(400, str(exc)) from exc


@app.post("/api/v1/grading/analyze-irt", openapi_extra=_input_schema(AnalyzeIRTRequest))
async def api_analyze_irt(request: Request):
    try:
        if request.headers.get("content-type", "").startswith("multipart/form-data"):
            rows, exam_id = await _read_csv(request)
            scores = await run_in_threadpool(grade_rows, rows, exam_id)
            matrix = [s["binary_responses"] for s in scores]
            result = await run_in_threadpool(fit_response_matrix, matrix)
            return {**result, "responses": scores, "collusion_flags": [], "total": len(scores)}
        req = AnalyzeIRTRequest.model_validate_json(await request.body())
        return await run_in_threadpool(analyze, req)
    except (ValueError, csv.Error) as exc:
        raise HTTPException(422 if isinstance(exc, ValidationError) else 400, str(exc)[:500]) from exc
