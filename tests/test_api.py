from fastapi.testclient import TestClient
from backend import main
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


def test_question_bank_defaults_and_limit(tmp_path, monkeypatch):
    monkeypatch.setattr(main, "DATA_DIR", tmp_path)
    (tmp_path / "questions_3000.csv").write_text(
        "answer,content\nZ,First\nB,Second\nA,Third\n", encoding="utf-8"
    )

    r = client.get("/api/v1/questions/bank?limit=2")

    assert r.status_code == 200
    data = r.json()
    assert data["total"] == 2
    assert data["questions"][0] == {
        "id": "Q0001",
        "topic": "Tổng hợp",
        "level": "Thông hiểu",
        "mode": "abcd",
        "content": "First",
        "options": ["", "", "", ""],
        "answer": 0,
        "answerLetter": "Z",
        "a_param": 1.0,
        "b_param": 0.0,
    }
    assert data["questions"][1]["answer"] == 1


def test_question_bank_missing_file_returns_404(tmp_path, monkeypatch):
    monkeypatch.setattr(main, "DATA_DIR", tmp_path)

    r = client.get("/api/v1/questions/bank")

    assert r.status_code == 404


def test_sample_responses_infers_answer_key_and_falls_back_to_all_rows(tmp_path, monkeypatch):
    monkeypatch.setattr(main, "DATA_DIR", tmp_path)
    csv_path = tmp_path / "responses_1000.csv"
    csv_path.write_text(
        "student_id,theta_true,q1,q2\n"
        "SV1,0.8,A,B\n"
        "SV2,-0.5,C,D\n",
        encoding="utf-8",
    )

    r = client.get("/api/v1/grading/sample-responses?limit=2")

    assert r.status_code == 200
    data = r.json()
    assert data["num_items"] == 2
    assert data["responses"][0]["binary_responses"] == [1, 1]
    assert data["responses"][1]["binary_responses"] == [0, 0]
    assert data["responses"][0]["exam_code"] == "101"
    assert data["responses"][0]["room_id"] == "P01"

    csv_path.write_text(
        "student_id,theta_true,q1\n"
        "SV1,-0.8,A\n"
        "SV2,-0.5,B\n",
        encoding="utf-8",
    )
    r = client.get("/api/v1/grading/sample-responses?limit=2")
    assert r.json()["responses"][0]["binary_responses"] == [1]
    assert r.json()["responses"][1]["binary_responses"] == [0]


def test_sample_responses_binary_and_empty_data(tmp_path, monkeypatch):
    monkeypatch.setattr(main, "DATA_DIR", tmp_path)
    csv_path = tmp_path / "responses_1000.csv"
    csv_path.write_text("student_id,q1,q2\nSV1,1,0\n", encoding="utf-8")

    r = client.get("/api/v1/grading/sample-responses")

    assert r.status_code == 200
    assert r.json()["responses"][0]["answers"] == ["1", "0"]
    assert r.json()["responses"][0]["binary_responses"] == [1, 0]

    csv_path.write_text("student_id,q1\n", encoding="utf-8")
    r = client.get("/api/v1/grading/sample-responses")
    assert r.json() == {"total": 0, "num_items": 0, "responses": []}


def test_sample_responses_missing_file_returns_404(tmp_path, monkeypatch):
    monkeypatch.setattr(main, "DATA_DIR", tmp_path)

    r = client.get("/api/v1/grading/sample-responses")

    assert r.status_code == 404


def test_question_import_validates_and_summarizes():
    invalid = client.post("/api/v1/questions/import", json={})
    assert invalid.status_code == 400

    r = client.post(
        "/api/v1/questions/import",
        json={
            "questions": [
                {"id": "Q1", "topic": "Algebra", "level": "Easy", "content": "Question 1", "answer": "A"},
                {"id": "Q2", "topic": "Algebra", "level": "Easy", "content": "Question 2", "answer": "B"},
            ],
            "generate_param_count": 1,
        },
    )

    assert r.status_code == 200
    assert r.json()["imported_count"] == 2
    assert r.json()["parameterized_count"] == 1
    assert r.json()["topic_summary"] == {"Algebra": 2}


def test_generate_exams_converts_value_error_to_400():
    r = client.post("/api/v1/exams/generate", json={"num_questions": 2, "num_codes": 4})

    assert r.status_code == 400


def test_seating_endpoint_returns_layout():
    r = client.post(
        "/api/v1/seating/optimize",
        json={"rows": 2, "cols": 2, "num_codes": 4, "radius": 1},
    )

    assert r.status_code == 200
    assert r.json()["active_seats"] == 4


def test_export_pdf_converts_value_error_to_400():
    r = client.post("/api/v1/exams/export-pdf", json={"num_questions": 2, "num_codes": 4})

    assert r.status_code == 400


def test_parallel_assembly_endpoint_validates_target_tif():
    payload = {
        "pool_limit": 100,
        "matrix_cells": [{"topic": "Tổ hợp & Hoán vị", "level": "Nhận biết", "count": 1}],
    }

    r = client.post("/api/v1/exams/assemble-parallel", json=payload)

    assert r.status_code == 200
    assert len(r.json()["forms"]) == 2

    payload["target_tif"] = [0.0]
    r = client.post("/api/v1/exams/assemble-parallel", json=payload)
    assert r.status_code == 400


def test_analyze_irt_with_students():
    r = client.post(
        "/api/v1/grading/analyze-irt",
        json={
            "response_matrix": [[1, 0, 1], [0, 0, 1], [1, 1, 1], [0, 1, 0]],
            "students": [
                {"id": "S1", "r": 0, "c": 0, "answers": ["A", "B", "A"], "key": ["C", "C", "C"]},
                {"id": "S2", "r": 0, "c": 1, "answers": ["A", "D", "A"], "key": ["C", "C", "C"]},
            ],
        },
    )

    assert r.status_code == 200
    assert r.json()["collusion_flags"][0]["student_1"] == "S1"
    assert r.json()["collusion_flags"][0]["student_2"] == "S2"


def test_analyze_irt_converts_value_error_to_400():
    r = client.post("/api/v1/grading/analyze-irt", json={"response_matrix": []})

    assert r.status_code == 400
