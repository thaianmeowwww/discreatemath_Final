# ExamGen – Hệ thống sinh đề thi hoán vị, xếp chỗ chống gian lận & phân tích 2PL-IRT

Đề tài 17 (Học phần Toán rời rạc – VJU). Kiến trúc 3 lớp tách biệt:
- `core/`: Thuật toán thuần Python (Hoán vị mất thứ tự, Hình vuông Latin, Đồ thị vua + DSATUR cân bằng, Newton-Raphson + EM cho 2PL-IRT, Phát hiện sao chép bài Wollack).
- `backend/`: FastAPI REST API & xuất PDF đề thi (`fpdf2`).
- `frontend/`: React + Tailwind + Recharts trực quan hóa sơ đồ chỗ ngồi và phổ IRT.
- `lean_proofs/`: Chứng minh hình thức cận Singleton bằng Lean 4 (`0 sorry`).

## Chạy nhanh bằng Docker
```bash
docker compose up --build
```

## Chạy kiểm thử & sinh dữ liệu mẫu
```bash
python scripts/generate_dataset.py
pytest --cov=core --cov=backend --cov-branch
```
