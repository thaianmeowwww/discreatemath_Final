# Nhập dữ liệu mẫu trong Normal Mode

Các tên, phòng và điểm đều là dữ liệu mô phỏng. Bốn CSV dùng mã hóa UTF-8.

1. Mở **Normal Mode → Câu hỏi → Tải đề lên**, chọn **01_cau_hoi.csv**. Tệp có 12 câu chia thành 4 ô: Tổ hợp và hoán vị / Lý thuyết đồ thị × Nhận biết / Thông hiểu.
2. Trong ma trận, chọn **2 câu mỗi ô**, để các ô khác bằng 0. Chọn **Dùng bộ câu hỏi này**, rồi tạo **4 mã**, khoảng cách tối thiểu **8**.
3. Mở **Dữ liệu → Tải danh sách thí sinh**, chọn **02_thi_sinh.csv**. Tệp có 24 thí sinh, 12 người mỗi phòng P01 và P02. Khi xếp chỗ có thể chọn phòng **3 × 4**, bán kính 1 và dùng đủ 12 ghế.
4. Mở **Dữ liệu → Tải bảng điểm**. Chọn một trong hai tệp sau tùy mục đích:
   - **03_diem_tong.csv** để thử nhập điểm thang 10. Có thể dùng mà chưa tạo đề.
   - **04_phan_hoi_8_cau.csv** để thử phân tích theo câu và IRT sau khi đã tạo đề **đúng 8 câu**. Cột q1–q8 theo thứ tự câu gốc. Giá trị 1 là đúng, 0 là sai. Điểm tổng của cùng thí sinh trong hai tệp khớp nhau.

## Nếu muốn chấm từ lựa chọn A, B, C, D

Sau khi tạo kỳ thi, vào tab **Sinh hoán vị** và chọn **Tải mẫu CSV chấm bài có exam_id**. Giữ ID do hệ thống xuất và nhập mã đề được phát cho từng thí sinh. Điền A–D theo **thứ tự in trên từng mã đề**. Ô để trống được tính sai. Mẫu phải được tải từ chính kỳ thi đang chấm vì ID thay đổi theo bộ đề.
