# Hệ thống sinh đề thi hoán vị & Tạo sơ đồ phòng thi

[![ExamGen CI](https://github.com/thaianmeowwww/discreatemath_Final/actions/workflows/ci.yml/badge.svg)](https://github.com/thaianmeowwww/discreatemath_Final/actions/workflows/ci.yml)
![Python](https://img.shields.io/badge/Python-3.11%2B-blue)
![Lean 4](https://img.shields.io/badge/Lean%204-v4.12.0-purple)
![React](https://img.shields.io/badge/Frontend-React%20%2B%20Vite-61dafb)
---

## 1. Tổng quan

Hệ thống giải quyết quy trình tổ chức thi trắc nghiệm quy mô lớn trên nền tảng Toán rời rạc chặt chẽ, đáp ứng đầy đủ các yêu cầu chức năng, chứng minh toán học, thực nghiệm và hướng mở rộng nghiên cứu:

- **Quản lý đề thi:** Lưu trữ và lọc câu hỏi theo chủ đề/mức độ; tích hợp bộ sinh câu hỏi tham số hóa kèm kiểm chứng chéo hai lời giải độc lập bằng cây cú pháp AST.
- **Sinh mã đề hoán vị khác biệt:**
  - Sinh hoán vị ngẫu nhiên đều bằng **Fisher–Yates** và sinh mất thứ tự bằng **lấy mẫu loại bỏ** hoặc **Martínez–Panholzer–Prodinger (2008)**. MPP không dùng lấy mẫu loại bỏ và thực hiện $O(q)$ bước số học; các phép chọn dùng số nguyên chính xác.
  - Tạo $k$ mã đề đôi một mất thứ tự ($d_H = q$) bằng **Hình vuông Latin** và xây dựng mã hoán vị $(q, d)$-PA bằng thuật toán tham lam ngẫu nhiên, đối chiếu với cận dưới **Gilbert–Varshamov** và cận trên **Singleton** $q!/(d-1)!$.
- **Tô màu sơ đồ phòng thi chống gian lận:**
  - Phép tô tường minh đạt đúng sắc số $\chi(G_r) = (r+1)^2$ trên lưới đầy đủ với khoảng cách Chebyshev $r$.
  - Thuật toán **DSATUR** cân bằng số lượng mã đề cho phòng thi có ghế hỏng/lối đi. **Bron–Kerbosch** tìm clique cực đại trên đồ thị nhỏ; với đồ thị lớn, chương trình dùng clique tìm được trong lân cận để làm cận dưới hợp lệ, không khẳng định đó là clique cực đại toàn cục.
- **Xuất đề, phân tích CTT/IRT 2PL:**
  - Xuất đề thi, đáp án và phiếu trả lời câu hỏi .
  - Chấm bài tự động từ tệp quét CSV, thống kê cổ điển (CTT) và ước lượng tham số câu hỏi $(a_i, b_i)$ cùng năng lực thí sinh $\theta_j$ theo mô hình **IRT 2PL** bằng **MML-EM (Bock & Aitkin, 1981)** và **Newton–Raphson + Armijo line search**.
- **Hướng mở rộng 1 — Lắp ráp đề thi song song MILP:** Tối ưu hóa minimax hàm thông tin đề thi (TIF) trên lưới năng lực bằng quy hoạch nguyên hỗn hợp HiGHS theo mô hình **van der Linden (2005)** (`core/milp_assembly.py`).
- **Hướng mở rộng 2 — Phát hiện sao chép bài thi:** Kết hợp đồ thị chỗ ngồi Chebyshev với chỉ số thống kê **$\omega$ (Wollack, 1997)** và hiệu chỉnh đa kiểm định **Bonferroni / Benjamini–Hochberg** (`core/collusion.py`).
- **Kiểm chứng hình thức Lean 4:** Chứng minh bằng máy định lý *Cận kiểu Singleton cho mã hoán vị* (đơn ánh chiếu tiền tố độ dài $q - d + 1$) trong `lean_proofs/PermutationCode.lean`.

---

## Chạy thử nhanh

Yêu cầu Python 3.11+, Node.js và npm. Từ thư mục gốc, mở hai terminal:

```powershell
python -m uvicorn backend.main:app --host 127.0.0.1 --port 8000
```

```powershell
cd frontend
npm ci
npm run dev
```

Mở URL Vite in trong terminal. API có tài liệu tương tác tại `http://127.0.0.1:8000/docs`. Hoặc chạy cả hai dịch vụ bằng `docker compose up --build`.

## Phạm vi bảo đảm

- Sinh mã bằng Hình vuông Latin bảo đảm khoảng cách Hamming bằng $q$ khi $k \le q$. Bộ sinh tham lam cho khoảng cách tùy chọn có thể trả ít mã hơn yêu cầu nếu hết số lần thử; cần kiểm tra `num_codes` và `min_distance` trong kết quả.
- Công thức sắc số đóng áp dụng cho lưới đầy đủ. Với ghế hỏng, DSATUR là thuật toán xấp xỉ; kết quả luôn được kiểm tra để không có hai ghế xung đột cùng mã. Chỉ báo `is_certified_optimal` khi cận clique và số màu khớp.
- Các CSV trong `data/` phục vụ demo và thực nghiệm tái lập. Ngân hàng câu hỏi mẫu chưa được thẩm định để dùng trong kỳ thi thật.
- API tự sinh seed mới 53-bit cho mỗi đề nếu người dùng không truyền seed; giới hạn này giữ seed nguyên vẹn khi hiển thị và gửi lại từ trình duyệt. Truyền cùng seed và cùng dữ liệu sẽ tạo cùng kết quả.

## 2. Kiến trúc thư mục dự án
```text
discreatemath_Final/
├── core/                        # Tầng 1: Thư viện lõi thuật toán tự cài đặt 100%
│   ├── permutations.py          # Fisher-Yates, MPP Derangement, Latin Square, Permutation Code
│   ├── seating.py               # Chebyshev Coloring, DSATUR cân bằng, Bron-Kerbosch Max-Clique
│   ├── question_generator.py    # Ngân hàng 3.000 câu & câu hỏi tham số hóa kiểm chứng AST
│   ├── irt.py                   # IRT 2PL: Newton-Raphson + Armijo, MML-EM Gauss-Hermite
│   ├── milp_assembly.py         # Mở rộng 1: Lắp ráp đề song song MILP (van der Linden)
│   └── collusion.py             # Mở rộng 2: Chỉ số sao chép omega (Wollack) & đồ thị chỗ ngồi
├── backend/                     # Tầng 2: REST API FastAPI & xuất PDF
│   ├── main.py                  # Endpoints API (/api/exams, /api/seating, /api/irt, ...)
│   ├── schemas.py               # Kiểm tra tính hợp lệ dữ liệu đầu vào (Pydantic v2)
│   └── services/pdf_exporter.py # Trình xuất đề thi & phiếu OMR định dạng PDF
├── frontend/                    # Tầng 3: Giao diện web React + Vite
│   └── src/components/          # Tab1–Tab8 (F1–F7 + Mở rộng), StudentPortal, ObserverPortal, QrBadge
├── lean_proofs/                 # Kiểm chứng hình thức Lean 4 (v4.12.0)
│   ├── PermutationCode.lean     # Chứng minh Cận kiểu Singleton (không sorry)
│   ├── lakefile.lean            # Cấu hình build Lake
│   └── lean-toolchain           # Phiên bản toolchain Lean 4
├── data/                        # Bộ dữ liệu quy mô chuẩn N1–N4
│   ├── questions_3000.csv       # Ngân hàng 3.000 câu hỏi
│   ├── responses_1000.csv       # 1.000 bài làm thí sinh phục vụ chấm tự động & IRT
│   └── irt_sim_2000x60.csv      # Dữ liệu mô phỏng 2.000 thí sinh × 60 câu đối chứng R mirt
├── scripts/                     # Tập lệnh tái lập thực nghiệm & sinh dữ liệu
│   ├── generate_dataset.py      # Sinh dữ liệu chuẩn với seed cố định
│   └── run_all_experiments.py   # Chạy toàn bộ thực nghiệm N1–N4
├── benchmarks/                  # Đo đạc hiệu năng & đối chứng R mirt
│   ├── compare_mirt.R           # Script R đối chứng gói mirt (Chalmers, 2012)
│   ├── profile_and_optimize.py  # Phân tích hotspot & tối ưu hóa (R8)
│   └── EXPERIMENT_SUMMARY.md    # Tổng hợp kết quả thực nghiệm
├── tests/                       # Bộ kiểm thử đơn vị, thuộc tính (Hypothesis) & phủ nhánh
├── .github/workflows/ci.yml     # GitHub Actions CI: pytest (>=85% branch coverage) & lake build
├── Dockerfile                   # Đóng gói container Backend + Frontend
└── docker-compose.yml           # Khởi chạy toàn bộ hệ thống bằng 1 lệnh
