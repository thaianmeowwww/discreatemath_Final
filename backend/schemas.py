from datetime import date
from typing import List, Literal, Optional, Tuple
from pydantic import BaseModel, ConfigDict, Field, StrictInt, model_validator


class MatrixCell(BaseModel):
    topic: str = Field(min_length=1)
    level: str = Field(min_length=1)
    count: int = Field(ge=1, le=100)


class GenerateExamRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")
    matrix_cells: list[MatrixCell] | None = Field(default=None, min_length=1)
    question_ids: list[str] | None = Field(default=None, min_length=2, max_length=100)
    bank_scope: Literal["all", "seed", "imported"] = "all"
    subject_name: str = Field(default="Toán Rời Rạc", min_length=1, max_length=120)
    exam_title: str = Field(default="KỲ THI KẾT THÚC HỌC PHẦN", min_length=1, max_length=160)
    exam_date: date | None = None
    duration_minutes: int | None = Field(default=None, ge=15, le=180)
    num_questions: int = Field(..., ge=2, le=100, description="Số câu hỏi mỗi đề (2..100)")
    num_codes: int = Field(..., ge=1, le=24, description="Số mã đề cần sinh (1..24)")
    seed: int | None = Field(
        default=None, ge=0, le=(1 << 53) - 1,
        description="Seed tùy chọn để tái lập; bỏ trống sẽ tự sinh seed mới",
    )
    min_distance: Optional[int] = Field(
        default=None, ge=1, le=100, description="Khoảng cách Hamming tối thiểu d_min giữa các mã đề"
    )


class ExamReference(BaseModel):
    model_config = ConfigDict(extra="forbid")
    exam_id: str = Field(pattern=r"^[a-f0-9]{64}$")
    document: Literal["papers", "answers", "combined"] = "combined"


class SeatingRequest(BaseModel):
    rows: int = Field(..., ge=1, le=30, description="Số hàng ghế")
    cols: int = Field(..., ge=1, le=30, description="Số cột ghế")
    broken_seats: List[Tuple[int, int]] = Field(default_factory=list)
    num_codes: int = Field(default=4, ge=1, le=24)
    radius: int = Field(default=1, ge=1, le=3)


class QuestionItem(BaseModel):
    model_config = ConfigDict(str_strip_whitespace=True, allow_inf_nan=False)
    id: str = Field(min_length=1, max_length=100)
    topic: str = Field(min_length=1)
    level: str = Field(min_length=1)
    content: str = Field(min_length=1, max_length=6000)
    options: list[str] = Field(min_length=2, max_length=4)
    answer: str
    a_param: float = Field(default=1.0, gt=0)
    b_param: float = 0.0

    @model_validator(mode="after")
    def validate_answer(self):
        self.answer = self.answer.upper()
        if self.answer not in list("ABCD"[:len(self.options)]):
            raise ValueError("Đáp án phải chỉ đến một lựa chọn có thật.")
        if not all(self.options) or len(set(self.options)) != len(self.options):
            raise ValueError("Lựa chọn trống hoặc trùng nhau.")
        return self


class QuestionsImportRequest(BaseModel):
    questions: List[QuestionItem] = Field(default_factory=list)
    generate_param_count: int = Field(default=0, ge=0, le=50)
    seed: int = Field(default=42)


class StudentResponseRow(BaseModel):
    exam_id: str | None = None
    exam_code: str | None = None
    id: str
    r: int = 0
    c: int = 0
    answers: List[str] = Field(default_factory=list)
    key: List[str] = Field(default_factory=list)
    binary_responses: List[int] = Field(default_factory=list)


class AnalyzeIRTRequest(BaseModel):
    exam_id: str | None = None
    response_matrix: List[List[StrictInt]]
    students: Optional[List[StudentResponseRow]] = None
    z_threshold: float = Field(default=3.0, ge=1.0, le=6.0)


class WollackStudent(BaseModel):
    model_config = ConfigDict(extra="forbid", allow_inf_nan=False)
    id: str = Field(min_length=1)
    r: int = Field(ge=0)
    c: int = Field(ge=0)
    theta: float
    answers: List[str] = Field(min_length=1)
    key: List[str] = Field(min_length=1)

    @model_validator(mode="after")
    def validate_response(self):
        if len(self.answers) != len(self.key):
            raise ValueError("Độ dài phiếu và khóa phải bằng nhau.")
        if any(len(answer) != 1 or answer not in "ABCD" for answer in self.answers + self.key):
            raise ValueError("Phiếu và khóa chỉ nhận đáp án A, B, C hoặc D.")
        return self


class WollackAnalysisRequest(BaseModel):
    model_config = ConfigDict(extra="forbid", allow_inf_nan=False)
    students: List[WollackStudent] = Field(min_length=1)
    items: List[Tuple[float, float]] = Field(min_length=1)
    alpha: float = Field(default=0.01, gt=0, lt=1)
    max_chebyshev_dist: int = Field(default=1, ge=0, le=30)
    correction: Literal["bonferroni", "bh"] = "bonferroni"

    @model_validator(mode="after")
    def validate_item_count(self):
        if any(a <= 0 for a, _ in self.items):
            raise ValueError("Tham số phân biệt a phải dương.")
        if any(len(student.answers) != len(self.items) for student in self.students):
            raise ValueError("Số câu trong phiếu phải khớp với số bộ tham số IRT.")
        return self


class ParallelAssemblyCell(BaseModel):
    topic: str
    level: str
    count: int = Field(..., ge=1, le=50)


class ParallelAssemblyRequest(BaseModel):
    num_forms: int = Field(default=2, ge=1, le=8)
    matrix_cells: List[ParallelAssemblyCell] = Field(min_length=1)
    theta_grid: List[float] = Field(min_length=1, default_factory=lambda: [-2.0, -1.0, 0.0, 1.0, 2.0])
    target_tif: Optional[List[float]] = None
    pool_limit: int = Field(default=200, ge=20, le=3000)
