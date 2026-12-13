from typing import List, Optional, Tuple
from pydantic import BaseModel, Field


class GenerateExamRequest(BaseModel):
    num_questions: int = Field(..., ge=2, le=100, description="Số câu hỏi mỗi đề (2..100)")
    num_codes: int = Field(..., ge=1, le=24, description="Số mã đề cần sinh (1..24)")
    seed: int = Field(default=42, description="Hạt giống ngẫu nhiên tái lập kết quả")
    min_distance: Optional[int] = Field(
        default=None, ge=1, le=100, description="Khoảng cách Hamming tối thiểu d_min giữa các mã đề"
    )


class SeatingRequest(BaseModel):
    rows: int = Field(..., ge=1, le=30, description="Số hàng ghế")
    cols: int = Field(..., ge=1, le=30, description="Số cột ghế")
    broken_seats: List[Tuple[int, int]] = Field(default_factory=list)
    num_codes: int = Field(default=4, ge=1, le=16)
    radius: int = Field(default=1, ge=1, le=3)


class QuestionItem(BaseModel):
    id: str
    topic: str
    level: str
    content: str
    options: List[str] = Field(default_factory=list)
    answer: str


class QuestionsImportRequest(BaseModel):
    questions: List[QuestionItem] = Field(default_factory=list)
    generate_param_count: int = Field(default=0, ge=0, le=50)
    seed: int = Field(default=42)


class StudentResponseRow(BaseModel):
    id: str
    r: int = 0
    c: int = 0
    answers: List[str] = Field(default_factory=list)
    key: List[str] = Field(default_factory=list)
    binary_responses: List[int] = Field(default_factory=list)


class AnalyzeIRTRequest(BaseModel):
    response_matrix: List[List[int]]
    students: Optional[List[StudentResponseRow]] = None
    z_threshold: float = Field(default=3.0, ge=1.0, le=6.0)


class ParallelAssemblyCell(BaseModel):
    topic: str
    level: str
    count: int = Field(..., ge=1, le=50)


class ParallelAssemblyRequest(BaseModel):
    num_forms: int = Field(default=2, ge=1, le=8)
    matrix_cells: List[ParallelAssemblyCell]
    theta_grid: List[float] = Field(default_factory=lambda: [-2.0, -1.0, 0.0, 1.0, 2.0])
    target_tif: Optional[List[float]] = None
    pool_limit: int = Field(default=200, ge=20, le=3000)
