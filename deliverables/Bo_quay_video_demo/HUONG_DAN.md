# Bộ quay video demo

Video mục tiêu 5 phút, dùng Demo Mode và dữ liệu mô phỏng.

## Chạy ứng dụng

Mở hai terminal từ thư mục gốc.

API

```powershell
.\.venv\Scripts\python.exe -m uvicorn backend.main:app --host 127.0.0.1 --port 8000
```

Giao diện

```powershell
cd frontend
npm run dev
```

Mở địa chỉ Vite, thường là `http://localhost:5173`. Demo Mode mặc định dùng dữ liệu mẫu trên trình duyệt. Normal Mode và thao tác nhập/lưu yêu cầu API. Chỉ trình diễn lắp ráp đề song song khi API và bộ giải hoạt động.

## Checklist

- [ ] Chạy thử tuyến màn hình trong kịch bản.
- [ ] Toàn màn hình, chữ đọc rõ, thông báo cá nhân đã đóng.
- [ ] Thu âm thử 15 giây và nghe lại.
- [ ] Đóng ứng dụng gây thông báo, cắm nguồn máy tính.
- [ ] Chuẩn bị ảnh dự phòng trong cùng thư mục.
- [ ] Nêu rõ dữ liệu mô phỏng và điều kiện chạy khi trình bày số liệu.

## Nhịp quay

| Thời gian | Nội dung |
|---|---|
| 0:00–0:25 | Giới thiệu hệ thống |
| 0:25–0:55 | Mô hình Toán rời rạc |
| 0:55–1:40 | Tạo mã và xem khoảng cách |
| 1:40–2:30 | Tô màu ghế và cận clique |
| 2:30–3:20 | Khóa chấm, khôi phục câu gốc |
| 3:20–4:15 | Kiểm chứng thuật toán |
| 4:15–4:45 | Kết quả và giới hạn |
| 4:45–5:00 | Kết luận |

Tệp DOCX có lời thoại đầy đủ. Slide trình chiếu nằm trong `Slide_demo_5_phut.pptx`. Ảnh PNG cùng thư mục có thể dùng làm hình dự phòng.
