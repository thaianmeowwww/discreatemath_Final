# Hệ thống tạo và kiểm soát chất lượng khảo thí

Đây là đồ án Toán rời rạc **Đề tài 17** về tổ chức thi trắc nghiệm. Hệ thống chọn câu theo ma trận đề, tạo mã bằng hoán vị, xếp mã theo sơ đồ ghế và chấm CSV theo khóa của đúng kỳ thi.

[![Kiểm thử tự động](https://github.com/thaianmeowwww/discreatemath_Final/actions/workflows/ci.yml/badge.svg)](https://github.com/thaianmeowwww/discreatemath_Final/actions/workflows/ci.yml)

## Chạy trên máy cá nhân

Cần **Python 3.11 trở lên**, **Node.js 24** và **npm**. Mở hai terminal từ thư mục gốc của dự án.

**Terminal 1 · API**

```powershell
python -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r requirements.txt
.\.venv\Scripts\python.exe -m uvicorn backend.main:app --host 127.0.0.1 --port 8000
```

Trên macOS hoặc Linux, dùng `.venv/bin/python` thay cho đường dẫn Python trong ví dụ.

**Terminal 2 · Giao diện**

```powershell
cd frontend
npm ci
npm run dev
```

Mở địa chỉ Vite in trong terminal, thường là [http://localhost:5173](http://localhost:5173). Giao diện mặc định gọi API ở cổng 8000. Nếu dùng địa chỉ khác, đặt `VITE_API_URL` trước khi chạy Vite. Xem các endpoint trong [Swagger UI](http://127.0.0.1:8000/docs).

Có thể chạy cả hai dịch vụ bằng `docker compose up --build`. Backend lưu ngân hàng nhập và đề đã sinh trong `var/examgen.sqlite3`. Đặt `EXAMGEN_DB` để dùng tệp khác. Khi chạy Docker, gắn ổ lưu trữ vào `/app/var` nếu cần giữ dữ liệu qua các lần tạo lại container.

## Chọn chế độ

### Trình diễn (Demo Mode)

Chỉ cần chạy **Terminal 2** và mở địa chỉ Vite. Giao diện mở sẵn chế độ **Trình diễn (Demo Mode)** với câu hỏi và thí sinh mô phỏng.

1. Mở **Tạo mã đề** để xem cùng một bộ câu được xáo thành nhiều mã. Mở **Sơ đồ chỗ ngồi** để xem cách gán mã khác nhau cho ghế gần nhau.
2. Mở **Sinh viên** để thử tra cứu và làm bài. Mở **Giám sát → Giám sát kỳ thi** để xem thống kê mô phỏng.
3. Mở **Giám sát → Kiểm chứng thuật toán**. Bấm **Chạy kiểm định** để xem tần suất các cách xáo câu hoặc **Tạo 2 đề tương đương** để so sánh hai đề dùng các câu khác nhau.

Khi máy chủ API hoạt động, nút tạo hai đề gọi bộ giải HiGHS. Khi mất kết nối, trình duyệt xét đủ 216 cách chia 12 câu mẫu thành hai đề, mỗi đề 6 câu theo đúng số câu của từng nhóm. Kiểm định tần suất xáo câu cũng có thể chạy trong trình duyệt.

### Nhập dữ liệu (Normal Mode)

Chạy **cả hai terminal**, kiểm tra [trạng thái API](http://127.0.0.1:8000/api/v1/health), rồi chọn **Nhập dữ liệu (Normal Mode)** trên thanh đầu trang. Giữ API chạy để nhập dữ liệu, tạo đề, tải PDF và chấm bài. Nếu đã mở web trước khi bật API, dùng nút thử kết nối lại khi thông báo xuất hiện.

Có thể chạy thử bằng [bộ CSV và hướng dẫn nhập mẫu](deliverables/Du_lieu_mau_Normal/HUONG_DAN.md).

1. Mở **Câu hỏi**, nhập `01_cau_hoi.csv`. Chọn 2 câu mỗi ô trong 4 ô chủ đề × mức độ để có đề 8 câu.
2. Mở **Tạo mã đề**, tạo **4 mã** với số vị trí khác nhau tối thiểu là **8**. Có thể tải riêng PDF phát thi và PDF đáp án. Lưu ID kỳ thi nếu cần mở lại đề đã lưu.
3. Ở **Tổng quan**, nhập `02_thi_sinh.csv` rồi mở **Sơ đồ chỗ ngồi**. Bộ mẫu có 24 thí sinh chia đều vào hai phòng. Có thể dùng lưới **3 × 4** và bán kính **1** cho mỗi phòng. Bán kính 1 tính cả ghế chéo cách tối đa một hàng và một cột. Cấu hình mỗi phòng được giữ khi chuyển phòng trong phiên làm việc.
4. Trong **Thống kê**, nhập `03_diem_tong.csv` để xem điểm đã có, hoặc nhập `04_phan_hoi_8_cau.csv` sau khi đã tạo đề 8 câu để phân tích đúng/sai theo câu gốc. Mở **Giám sát kỳ thi** để xem tổng hợp và in báo cáo.

Khi muốn **chấm từ đáp án A–D**, tải mẫu CSV từ chính kỳ thi đang chấm. Giữ cột `exam_id`, điền SBD, mã đề và đáp án theo **thứ tự in trên mã đã phát**. Câu bỏ trống được tính sai. Hệ thống từ chối phiếu có ID kỳ thi không khớp và đưa kết quả về thứ tự câu gốc trước khi thống kê.

## Các thuật toán chính

| Bài toán | Cách làm và phạm vi bảo đảm |
| --- | --- |
| Xáo câu và sinh mất thứ tự | Fisher–Yates sinh hoán vị đều. Lấy mẫu loại bỏ và Martínez–Panholzer–Prodinger sinh mất thứ tự. MPP dùng truy hồi đếm số cách hoàn tất và chọn nhánh bằng số nguyên. |
| Tạo nhiều mã đề | Dịch vòng cho các mã khác nhau ở cả `q` vị trí khi số mã không vượt `q`. Khi yêu cầu khoảng cách đúng mức tối đa `d = q`, phép dựng đạt cận Singleton ở `q` mã. Với cấu hình khác, tìm kiếm tham lam giữ các ứng viên đạt khoảng cách yêu cầu với mọi mã đã chọn. Hết lượt thử trước khi đủ mã là kết quả của lần tìm đó. |
| Xếp mã cho ghế | Hai ghế hoạt động nối cạnh nếu khoảng cách Chebyshev không vượt bán kính `r`. Đếm ghế trong các khối tối đa `(r+1) × (r+1)` cho kích thước clique lớn nhất. DSATUR tìm cách gán mã và hậu kiểm từng cạnh. Khi số mã dùng bằng kích thước clique lớn nhất, hệ thống chứng nhận tối ưu về **số mã**. Độ cân bằng số ghế theo mã được đánh giá riêng. |
| Chấm và phân tích | Khóa và ánh xạ được giữ theo từng bộ đề. Kết quả hỗ trợ thống kê cổ điển và IRT 2PL khi dữ liệu đủ điều kiện. Hai hướng mở rộng là lắp ráp đề song song bằng MILP và rà soát cặp bài có đáp án trùng khớp bằng Wollack. |

Cách đếm clique theo khối dùng một tính chất của lưới Chebyshev: trong một clique, độ chênh hàng lớn nhất và độ chênh cột lớn nhất đều không vượt `r`. Vì vậy mọi clique nằm trong một khối như trên. Ngược lại, các ghế hoạt động trong cùng khối đều đôi một kề nhau.

[Tệp Lean 4](lean_proofs/PermutationCode.lean) kiểm chứng tính đơn ánh của phép chiếu tiền tố dùng trong chứng minh cận Singleton. Dữ liệu trong `data/` và bộ CSV nhập mẫu là dữ liệu mô phỏng phục vụ minh họa và kiểm thử.

## Kiểm thử và tái lập

**Python** — từ thư mục gốc, dùng môi trường ảo đã cài phụ thuộc:

```powershell
.\.venv\Scripts\python.exe -m pip install pytest pytest-cov hypothesis httpx mypy
.\.venv\Scripts\python.exe -m mypy core backend extensions --ignore-missing-imports
.\.venv\Scripts\python.exe -m pytest --cov=core --cov-branch
```

**Frontend** — giữ API chạy ở cổng 8000 khi thực hiện `npm test`:

```powershell
cd frontend
npm run lint
npm run build
npm test
```

**Lean và thực nghiệm** — cài Elan để dùng phiên bản Lean được khai báo trong `lean_proofs/lean-toolchain`. Chạy `lake build` trong `lean_proofs`. Từ thư mục gốc, chạy `python scripts/run_all_experiments.py` bằng Python của môi trường đã cài phụ thuộc. Có thể chạy thêm `python benchmarks/profile_and_optimize.py` để đo tối ưu ma trận Hamming. Xem [kết quả N1–N4](benchmarks/EXPERIMENT_SUMMARY.md) và [kịch bản đối chứng R mirt](benchmarks/compare_mirt.R).

## Cấu trúc kho mã

| Thư mục | Nội dung |
| --- | --- |
| [core/](core) | Sinh câu, mã hoán vị, tô màu, IRT và các thuật toán mở rộng |
| [backend/](backend) | FastAPI, SQLite, chấm bài và xuất PDF |
| [frontend/](frontend) | Giao diện React/Vite và kiểm thử tích hợp API |
| [lean_proofs/](lean_proofs) | Mô hình và chứng minh Lean 4 |
| [data/](data), [scripts/](scripts), [benchmarks/](benchmarks) | Dữ liệu mô phỏng, lệnh tái lập và kết quả |
| [tests/](tests), [CI](.github/workflows/ci.yml) | Kiểm thử lõi và kiểm tra tự động |
| [deliverables/](deliverables) | Tài liệu đồ án và bộ CSV nhập mẫu |
