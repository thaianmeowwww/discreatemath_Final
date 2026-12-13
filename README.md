# ExamGen – Sinh đề thi hoán vị, Sơ đồ chỗ ngồi chống gian lận & Phân tích 2PL-IRT

**Đề tài 17 – Học phần Toán rời rạc (VJU).** Kiến trúc 3 lớp tách biệt (R2):
- `core/`: Lõi thuật toán tự cài đặt (Fisher-Yates, Lấy mẫu loại bỏ, Martínez–Panholzer–Prodinger 2008, Hình vuông Latin, Mã hoán vị tham lam, Đồ thị vua Chebyshev + DSATUR cân bằng + Bron–Kerbosch clique, 2PL-IRT Newton-Raphson + MML-EM, Lắp ráp đề song song MILP van der Linden 2005, Chỉ số sao chép $\omega$ Wollack 1997).
- `backend/`: FastAPI REST API & xuất PDF đề thi (`fpdf2`).
- `frontend/`: React + Tailwind + Recharts (8 tab tương tác).
- `lean_proofs/`: Chứng minh hình thức cận kiểu Singleton bằng Lean 4 (`0 sorry`).

## 1. Khởi chạy trọn bộ bằng Docker (1 lệnh)
```bash
docker compose up --build
```
- Backend API & Swagger: `http://localhost:8000/docs`
- Frontend Web App: `http://localhost:5173`

## 2. Sinh dữ liệu N1–N4 & Tái lập toàn bộ thực nghiệm
```bash
pip install -r requirements.txt
python scripts/generate_dataset.py
python scripts/run_all_experiments.py
python benchmarks/profile_and_optimize.py
```
Kết quả thực nghiệm (Trung vị & IQR qua 30 lần lặp, `SEED = 20261217`) được tự động lưu tại `benchmarks/EXPERIMENT_SUMMARY.md`.

## 3. Kiểm thử & Kiểm chứng hình thức Lean 4
```bash
pytest --cov=core --cov=backend --cov-branch --cov-fail-under=85
mypy core backend --ignore-missing-imports
cd lean_proofs && lake build
```
