from pydantic import BaseModel, Field
from typing import List, Tuple

class GenerateExamRequest(BaseModel):
    num_questions: int = Field(..., ge=2, le=100, description="Số câu hỏi mỗi đề (2..100)")
    num_codes: int = Field(..., ge=1, le=24, description="Số mã đề cần sinh (1..24)")
    seed: int = Field(default=42, description="Hạt giống ngẫu nhiên tái lập kết quả")

class SeatingRequest(BaseModel):
    rows: int = Field(..., ge=1, le=30, description="Số hàng ghế")
    cols: int = Field(..., ge=1, le=30, description="Số cột ghế")
    broken_seats: List[Tuple[int, int]] = Field(default_factory=list)
    num_codes: int = Field(default=4, ge=1, le=16)
    radius: int = Field(default=1, ge=1, le=3)