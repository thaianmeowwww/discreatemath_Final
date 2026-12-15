"""Integration tests with isolated storage and independent answer oracles."""
import csv
import io
import math
import re
from collections import Counter

import pytest
from fastapi.testclient import TestClient

from backend.main import app
from backend.services.exams import DATA
from core.irt import _gauss_hermite_21_grid, estimate_2pl_em, estimate_ability_mle
from core.collusion import detect_collusion_pairs
from core.question_generator import generate_kings_coloring_question, generate_singleton_bound_question
from core.seating import solve_balanced_dsatur


@pytest.fixture()
def client(tmp_path, monkeypatch):
    monkeypatch.setenv("EXAMGEN_DB", str(tmp_path / "test.sqlite3"))
    with TestClient(app) as test_client:
        yield test_client


GENERATE = "/api/v1/exams/generate"
PDF = "/api/v1/exams/export-pdf"
GRADE = "/api/v1/grading/analyze-irt"
IMPORT = "/api/v1/questions/import"
BANK = "/api/v1/questions/bank?limit=5000"


def test_new_bank_and_templates(client):
    questions = client.get(BANK).json()["questions"]
    assert len({q["content"] for q in questions}) == len(questions) == 3000
    for q in questions:
        assert len(set(q["options"])) == len(q["options"]) == 4
    for question in [generate_kings_coloring_question(r) for r in range(1, 6)] + [
        generate_singleton_bound_question(q, d) for q in range(2, 9) for d in range(2, q+1)
    ]:
        assert len(set(question["options"])) == 4
        assert question["answer"] in question["options"]


def test_import_is_atomic_and_idempotent(client):
    upload = {"file": ("bank.csv", (DATA / "questions_3000.csv").read_bytes(), "text/csv")}
    assert client.post(IMPORT, files=upload).json()["added_count"] == 0
    question = dict(id="new", topic="T", level="L", content="1+1?", options=["1","2"], answer="B")
    conflict = dict(question, id="Q0001")
    assert client.post(IMPORT, json={"questions": [question, conflict]}).status_code == 400
    assert len(client.get(BANK).json()["questions"]) == 3000
    assert client.post(IMPORT, json={"questions": [question]}).json()["added_count"] == 1
    assert client.get(BANK).json()["questions"][-1]["id"] == "new"
    assert client.post(IMPORT, json={"questions": [dict(question, answer="D")]}).status_code == 422


def test_matrix_pdf_and_grade_500(client):
    bank = client.get(BANK).json()["questions"]
    lookup = {q["id"]: q["options"][q["answer"]] for q in bank}
    cells = [dict(topic=q["topic"], level=q["level"], count=30) for q in bank[:2]]
    params = dict(num_questions=60, num_codes=24, min_distance=60, seed=42, matrix_cells=cells)
    exam = client.post(GENERATE, json=params).json()
    assert len(exam["codes"]) == 24
    assert len({tuple(c["answer_key"]) for c in exam["codes"]}) == 24
    assert exam["exam_id"] == client.post(GENERATE, json=params).json()["exam_id"]
    for form in exam["codes"]:
        assert Counter((q["topic"], q["level"]) for q in form["items"]) == {
            (c["topic"], c["level"]): c["count"] for c in cells
        }
    stream = io.StringIO()
    writer = csv.writer(stream)
    writer.writerow(["student_id", "exam_code"] + [f"q{i+1}" for i in range(60)])
    expected = []
    for i in range(500):
        form = exam["codes"][i%24]
        row = [f"TEST{i}", form["code_id"]]
        bits = [0] * 60
        for j, q in enumerate(form["items"]):
            correct = q["shuffledOptions"].index(lookup[q["id"]])
            assert form["answer_key"][j] == "ABCD"[correct]
            bit = int((i+j) % 3 != 0)
            row.append("ABCD"[(correct + 1 - bit) % 4])
            bits[q["origPos"] - 1] = bit
        expected.append(bits)
        writer.writerow(row)
    response = client.post(GRADE, data={"exam_id": exam["exam_id"]},
                           files={"file": ("answers.csv", stream.getvalue(), "text/csv")})
    assert response.status_code == 200
    result = response.json()
    assert [s["binary_responses"] for s in result["responses"]] == expected
    assert len(result["irt"]["thetas"]) == 500
    original = client.post(GENERATE, json=dict(num_questions=4,num_codes=4)).json()
    pdf = client.post(PDF, json={"exam_id": original["exam_id"]})
    assert pdf.content.startswith(b"%PDF")
    assert len(re.findall(rb"/Type\s*/Page\b", pdf.content)) >= 5
    assert client.post(PDF, json={"exam_id": "0"*64}).status_code == 400


def test_sample_key_stability(client):
    def sample(limit):
        return client.get(f"/api/v1/grading/sample-responses?limit={limit}").json()["responses"][0]
    assert sample(1) == sample(500)
    assert sample(1)["correct_count"] == 10
    assert client.post(GRADE, json={"response_matrix":[[1]], "students":[
        {"id":"X", "exam_code":"MA999", "answers":["B"]}
    ]}).status_code == 400


@pytest.mark.parametrize("args", [
    dict(num_questions=4, num_codes=2, min_distance=5),
    dict(num_questions=2, num_codes=3, min_distance=1),
    dict(num_questions=4, num_codes=2, matrix_cells=[dict(topic="missing", level="L", count=4)]),
])
def test_impossible_generation(client, args):
    assert client.post(GENERATE, json=args).status_code == 400


def test_no_conflicts_or_false_flags():
    with pytest.raises(ValueError):
        solve_balanced_dsatur(2, 2, set(), 3)
    plan = solve_balanced_dsatur(5, 8, set(), 4)
    assert plan["acr_percent"] == 0 and set(plan["color_counts"].values()) == {10}
    s = dict(id="one", r=0, c=0, answers=["B"]*20, key=["A"]*20)
    assert not detect_collusion_pairs([s,dict(s, id="two", c=1, key=["B"]*20)])


def test_irt_estimator_and_input_contract():
    assert estimate_ability_mle([1,1,1,0], [(1,0)]*4) == pytest.approx(math.log(3))
    nodes, weights = _gauss_hermite_21_grid()
    assert sum(w*x**4 for x,w in zip(nodes,weights)) == pytest.approx(3,abs=1e-10)
    for bad in ([[2]], [[-1]]):
        with pytest.raises(ValueError):
            estimate_2pl_em(bad)
    with pytest.raises(ValueError):
        estimate_2pl_em([[1]],quadrature="bad")
    for rule in ("normal61","gh21"):
        result = estimate_2pl_em([[1,0],[0,1]],quadrature=rule)
        assert all(math.isfinite(t) for t in result["thetas"])


def test_sample_upload_does_not_silently_grade_other_exams(client):
    sample = (DATA / "responses_1000.csv").read_bytes().splitlines()[:501]
    def post(rows):
        return client.post(GRADE, files={"file": ("answers.csv", b"\n".join(rows), "text/csv")})
    assert post(sample).json()["total"] == 500
    assert post([sample[0], sample[1].replace(b"SV0001", b"OTHER")]).status_code == 400
    assert post([sample[0], sample[1].replace(b"MA102", b"MA999")]).status_code == 400


def test_reject_invalid_input_before_irt(client):
    for mat in ([[1, 0], [2, 1]], [[1], [-1]], [[1.2]], [[1], []], []):
        assert client.post(GRADE, json={"response_matrix": mat}).status_code in (400, 422)
    assert client.post(IMPORT, files={"file": ("bad.csv", b"id,id\n1,2", "text/csv")}).status_code == 400
    assert client.post(IMPORT, json={"generate_param_count": 5}).json()["added_count"] == 5
    assert client.get("/openapi.json").status_code == 200


def test_generated_answers_verified_and_restored(client):
    exam = client.post(GENERATE, json={"num_questions": 4, "num_codes": 2}).json()
    students = [dict(id=str(i), r=0, c=i, exam_code=form["code_id"], answers=form["answer_key"])
                for i, form in enumerate(exam["codes"])]
    payload = dict(exam_id=exam["exam_id"], students=students, response_matrix=[[1]*4, [1]*4])
    assert client.post(GRADE, json=payload).status_code == 200
    payload["response_matrix"][0][0] = 0
    assert client.post(GRADE, json=payload).status_code == 400
