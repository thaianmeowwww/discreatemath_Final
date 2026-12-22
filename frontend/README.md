# Giao diện hệ thống khảo thí

Giao diện React cho đề tài 17. Ứng dụng gọi API FastAPI để nạp ngân hàng câu hỏi, sinh mã đề, xếp chỗ, xuất PDF và phân tích phiếu trả lời.

## Chạy ở máy phát triển

Mở hai terminal từ thư mục gốc repo.

Terminal 1 - khởi chạy API:

```powershell
python -m uvicorn backend.main:app --host 127.0.0.1 --port 8000
```

Terminal 2 - khởi chạy giao diện:

```powershell
cd frontend
npm ci
npm run dev
```

Mở địa chỉ Vite in ra trong terminal. Mặc định giao diện gọi `/api` cùng địa chỉ web. Vite chuyển tiếp yêu cầu đến `http://127.0.0.1:8000`. Có thể đổi đích chuyển tiếp bằng biến môi trường `EXAMGEN_API_PROXY_TARGET`. Khi triển khai giao diện và API ở hai địa chỉ khác nhau, cấu hình `VITE_API_URL` trước khi build, ví dụ:

```powershell
$env:VITE_API_URL = 'https://api.example.org'
npm run build
```

Có thể chạy cả hai dịch vụ bằng `docker compose up --build` từ thư mục gốc; giao diện ở cổng `5173`, API ở cổng `8000`.

## Luồng demo đề tài

1. **Câu hỏi:** lọc câu theo chủ đề và mức độ; nạp câu hỏi từ văn bản hoặc tệp.
2. **Sinh hoán vị:** chọn ma trận đề, số câu, số mã đề và khoảng cách Hamming; xuất PDF.
3. **Sơ đồ chỗ ngồi:** nhập kích thước phòng, ghế hỏng, bán kính xung đột và số mã đề.
4. **Thống kê:** nạp phiếu CSV để chấm theo khóa và xem phân tích CTT/IRT.
5. **Kiểm chứng:** xem minh họa và kết quả thuật toán ở các tab dành cho khảo thí, giám sát.

Để chấm phiếu của kỳ thi vừa tạo, giữ `exam_id` do API trả về và dùng đúng mã đề trên phiếu. Dữ liệu trong `data/` là dữ liệu mẫu/mô phỏng để demo; cần thay bằng ngân hàng đã được giảng viên duyệt trước khi dùng cho kỳ thi thật.

## Lệnh frontend

```powershell
npm run build
npm run lint
npm test
```

`npm test` là kiểm thử tích hợp và cần API đang chạy tại `http://127.0.0.1:8000`.
