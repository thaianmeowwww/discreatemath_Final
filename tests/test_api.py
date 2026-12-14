from fastapi.testclient import TestClient
from backend.main import app

client = TestClient(app)


def test_health():
    r = client.get("/api/health")
    assert r.status_code == 200
    assert r.json()["core_pure_python"] is True


def test_generate_and_pdf():
    r = client.post("/api/v1/exams/generate", json={"num_questions": 10, "num_codes": 4, "seed": 42})
    assert r.status_code == 200
    assert len(r.json()["codes"]) == 4

    pdf_r = client.post("/api/v1/exams/export-pdf", json={"num_questions": 10, "num_codes": 4, "seed": 42})
    assert pdf_r.status_code == 200
    assert pdf_r.headers["content-type"] == "application/pdf"


def test_seating_zero_active_seats_r7():
    r = client.post(
        "/api/v1/seating/optimize",
        json={"rows": 2, "cols": 2, "broken_seats": [[0, 0], [0, 1], [1, 0], [1, 1]], "num_codes": 4, "radius": 1},
    )
    assert r.status_code == 400


def test_analyze_irt_endpoint():
    mat = [[1, 0, 1], [0, 0, 1], [1, 1, 1], [0, 1, 0]]
    r = client.post("/api/v1/grading/analyze-irt", json={"response_matrix": mat})
    assert r.status_code == 200
    assert len(r.json()["irt"]["items"]) == 3


def test_export_omr_sheet_pdf():
    from backend.services.pdf_exporter import export_omr_sheet_pdf
    pdf_bytes = export_omr_sheet_pdf(total_questions=30, subject_name="Toán rời rạc")
    assert isinstance(pdf_bytes, (bytes, bytearray))
    assert pdf_bytes[:4] == b"%PDF"
