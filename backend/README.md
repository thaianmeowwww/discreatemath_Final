# API của hệ thống khảo thí

Chạy từ thư mục gốc của repo với Python 3.11 và các gói trong `requirements.txt`.

```powershell
python -m uvicorn backend.main:app --host 127.0.0.1 --port 8000
```

Mở [Swagger UI](http://127.0.0.1:8000/docs). Dữ liệu nhập thêm và các bộ đề đã sinh được lưu trong SQLite tại `var/examgen.sqlite3`. Biến môi trường `EXAMGEN_DB` đặt đường dẫn khác. Khi chạy trong container, gắn ổ lưu trữ bền vững tại `/app/var` để giữ bộ đề qua các lần tạo lại container.

## Từ ngân hàng đến phiếu điểm

1. `GET /api/v1/questions/bank?limit=5000` trả các câu hiện có. `POST /api/v1/questions/import` nhận JSON với mảng `questions` hoặc tệp CSV UTF-8 trong trường multipart `file`. Các cột gồm `id,topic,level,content,opt_a,opt_b,opt_c,opt_d,answer`. Có thể kèm `a_param,b_param`. Dùng 2–4 phương án khác nhau, khóa dạng chữ. ID cũ với nội dung giống hệt được bỏ qua. Xung đột nội dung hủy cả lần nhập.
2. `POST /api/v1/exams/generate` nhận JSON như ví dụ dưới đây. Kết quả chứa đề, đáp án, ma trận Hamming và `exam_id`. Lưu mã này để in và chấm cùng một bộ đề, kể cả khi ngân hàng thay đổi. Mỗi câu trong `items` dùng vị trí gốc bắt đầu từ 1 và chỉ số phương án gốc bắt đầu từ 0.
3. `POST /api/v1/exams/export-pdf` nhận JSON có trường `exam_id`. Tệp dành cho cán bộ khảo thí có cả phần đáp án ở đầu. Tách phần này trước khi phát cho thí sinh. API vẫn hỗ trợ truyền cấu hình sinh đề để tạo mới.
4. `POST /api/v1/grading/analyze-irt` nhận multipart gồm `exam_id` và tệp `file` có các cột `student_id,exam_code,q1,...,q60`. Dùng mã như `MÃ 101`, `MA101` hoặc `101`. Điền phương án theo thứ tự trên bản in. Hệ thống trả điểm thang 10 và phục hồi thứ tự câu gốc trước khi ước lượng IRT. Chỉ phiếu khớp dữ liệu mẫu trong `data/responses_1000.csv` được dùng khóa mẫu khi thiếu `exam_id`.
5. Nếu đã có ma trận nhị phân quy về cùng thứ tự câu, gửi JSON với trường `response_matrix`. Khi gửi cả `exam_id` và `students`, từng phần tử phải có `id`, `exam_code`, `answers` khớp với ma trận. Các tọa độ ghế `r,c` bắt đầu từ 0.

6. `POST /api/v1/collusion/wollack` nhận danh sách thí sinh đã có `theta`, vị trí `r,c`, phiếu và khóa đáp án theo cùng thứ tự câu; `items` là danh sách cặp `[a,b]` từ IRT 2PL. API kiểm tra các cặp trong bán kính Chebyshev và hiệu chỉnh p-value hai chiều, sau đó hiệu chỉnh nhiều cặp bằng Bonferroni hoặc Benjamini–Hochberg. Kết quả chỉ là danh sách cần rà soát, không phải kết luận vi phạm.
7. `GET /api/v1/experiments/permutation-uniformity?samples=9000&seed=42` lấy mẫu từ bộ sinh MPP đang dùng và trả thống kê Pearson cùng seed. Mỗi ô có tần suất kỳ vọng ít nhất 5; p-value lớn chỉ nói rằng mẫu chưa cho thấy bằng chứng chống lại giả thuyết đều.

```json
{
  "num_questions": 60,
  "num_codes": 24,
  "min_distance": 60,
  "seed": 42,
  "matrix_cells": [
    {"topic": "Tổ hợp & Hoán vị", "level": "Nhận biết", "count": 30},
    {"topic": "Lý thuyết Đồ thị", "level": "Nhận biết", "count": 30}
  ]
}
```

`seed` là tùy chọn (0 đến $2^{53}-1$). Nếu bỏ trống, API sinh seed mới 53-bit và trả seed trong kết quả; gửi seed đó ở lần gọi sau để tái lập chính xác, kể cả khi đi qua JavaScript.

## Kiểm thử và đối chứng

Dùng các gói kiểm thử đã liệt kê trong `.github/workflows/ci.yml`. Đối chứng cần R và gói mirt. Chạy từ gốc repo.

```powershell
python -m pytest tests --cov=core --cov-branch --cov-report=term-missing
python -m mypy core backend extensions --ignore-missing-imports
Rscript benchmarks/compare_mirt.R
python scripts/run_all_experiments.py
```

Kết quả ở [bảng thực nghiệm](../benchmarks/EXPERIMENT_SUMMARY.md). Hai bộ ước lượng dùng chung dữ liệu và dung sai 1e-7. So sánh từng cặp cùng lưới tích phân. Mặc định Python dùng Gauss–Hermite 21 nút. Chế độ `normal61` dành cho đối chứng lưới thường của mirt. Hàm ước lượng năng lực riêng tính MLE cho phiếu có cả đúng và sai. Phân tích EM trả MAP cho từng thí sinh để so sánh với `fscores(method="MAP")`. Trường `converged` báo trạng thái hội tụ của EM.

Ngân hàng kèm theo là dữ liệu toán rời rạc sinh từ mẫu để kiểm thử, chưa được thẩm định làm đề thi thật. Chạy `scripts/generate_dataset.py` sẽ ghi lại các CSV mẫu trong `data/` với seed 42.
