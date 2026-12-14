# ExamGen — Hệ thống Sinh đề thi Hoán vị & Sơ đồ chỗ ngồi Chống gian lận

[![ExamGen CI](https://github.com/thaianmeowwww/discreatemath_Final/actions/workflows/ci.yml/badge.svg)](https://github.com/thaianmeowwww/discreatemath_Final/actions/workflows/ci.yml)
![Python](https://img.shields.io/badge/Python-3.11%2B-blue)
![Lean 4](https://img.shields.io/badge/Lean%204-v4.12.0-purple)
![React](https://img.shields.io/badge/Frontend-React%20%2B%20Vite-61dafb)

**Học phần:** Toán rời rạc
**Đề tài 17:** *Sinh đề thi hoán vị và sơ đồ chỗ ngồi chống gian lận*

---

## 1. Tổng quan & Tính năng chính

ExamGen giải quyết trọn vẹn quy trình tổ chức thi trắc nghiệm quy mô lớn trên nền tảng Toán rời rạc chặt chẽ, đáp ứng đầy đủ các yêu cầu chức năng (**F1–F7**), chứng minh toán học (**T1–T6**), thực nghiệm nghiệm thu (**N1–N4**) và **2 hướng mở rộng nghiên cứu**:

- **Quản lý ngân hàng & Ma trận đề thi (F1, F6):** Lưu trữ và lọc câu hỏi theo chủ đề/mức độ (`data/questions_3000.csv`); tích hợp bộ sinh câu hỏi tham số hóa kèm kiểm chứng chéo hai lời giải độc lập bằng cây cú pháp AST (`core/question_generator.py`).
- **Sinh mã đề hoán vị khác biệt mạnh (F2, T1–T4):**
  - Sinh hoán vị ngẫu nhiên đều bằng **Fisher–Yates** và sinh mất thứ tự (derangement) bằng **Lấy mẫu loại bỏ** & thuật toán tất định $O(q)$ không loại bỏ của **Martínez–Panholzer–Prodinger (2008)**.
  - Tạo $k$ mã đề đôi một mất thứ tự ($d_H = q$) bằng **Hình vuông Latin** và xây dựng mã hoán vị $(q, d)$-PA bằng thuật toán tham lam ngẫu nhiên hóa, đối chiếu với cận dưới **Gilbert–Varshamov** và cận trên **Singleton** $q!/(d-1)!$.
- **Tô màu sơ đồ phòng thi chống gian lận (F3, T5):**
  - Phép tô tường minh đạt đúng sắc số $\chi(G_r) = (r+1)^2$ trên lưới đầy đủ với khoảng cách Chebyshev $r$.
  - Thuật toán **DSATUR** cân bằng số lượng mã đề cho phòng thi có ghế hỏng/lối đi, kèm thuật toán **Bron–Kerbosch** tìm clique cực đại $\omega(G)$ làm cận dưới chứng nhận tính tối ưu.
- **Xuất đề PDF, Chấm phiếu CSV & Phân tích CTT/IRT 2PL (F4, F5, F7, T6):**
  - Xuất đề thi, đáp án và phiếu trả lời OMR ra định dạng PDF (`backend/services/pdf_exporter.py`).
  - Chấm bài tự động từ tệp quét CSV (`data/responses_1000.csv`), thống kê cổ điển (CTT) và ước lượng tham số câu hỏi $(a_i, b_i)$ cùng năng lực thí sinh $\theta_j$ theo mô hình **IRT 2PL** bằng **MML-EM (Bock & Aitkin, 1981)** và **Newton–Raphson + Armijo line search** (`core/irt.py`).
- **Hướng mở rộng 1 — Lắp ráp đề thi song song MILP:** Tối ưu hóa minimax hàm thông tin đề thi (TIF) trên lưới năng lực bằng quy hoạch nguyên hỗn hợp HiGHS theo mô hình **van der Linden (2005)** (`core/milp_assembly.py`).
- **Hướng mở rộng 2 — Phát hiện sao chép bài thi:** Kết hợp đồ thị chỗ ngồi Chebyshev với chỉ số thống kê **$\omega$ (Wollack, 1997)** và hiệu chỉnh đa kiểm định **Bonferroni / Benjamini–Hochberg** (`core/collusion.py`).
- **Kiểm chứng hình thức Lean 4 (M6):** Chứng minh bằng máy định lý *Cận kiểu Singleton cho mã hoán vị* (đơn ánh chiếu tiền tố độ dài $q - d + 1$) trong `lean_proofs/PermutationCode.lean` (Lean 4 thuần, hoàn chỉnh 100% không `sorry`).

---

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