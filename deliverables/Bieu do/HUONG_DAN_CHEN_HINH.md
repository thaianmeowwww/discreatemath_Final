# Bộ hình và biểu đồ cho báo cáo

Tệp Word được giữ nguyên. Bộ này gồm 10 hình riêng để lựa chọn chèn; tám hình phục vụ trực tiếp thuật toán/thực nghiệm, hai hình 05–06 hỗ trợ giải thích 2PL. Không bắt buộc chèn cả mười.

## Cách chèn và định dạng

Trong Word: Insert → Pictures → This Device, chọn PNG tương ứng; dùng In Line with Text và căn giữa. Giữ đúng tỷ lệ, rộng khoảng 15–16 cm (hình nhiều chữ có thể dùng 16,5 cm nếu vừa lề). PNG ở độ phân giải 350 dpi. Các hình dùng Times New Roman; phần chú thích và lời giải thích trong Word đặt Times New Roman 14. Không kéo ảnh vượt lề.

Đặt chú thích ngay dưới hình và giải thích dưới chú thích. Đánh số hình theo thứ tự xuất hiện trong từng chương, theo hệ thống bạn đang dùng. Các số 01–10 trong tên tệp chỉ để quản lý bộ hình, không phải số hình bắt buộc trong báo cáo.

Nếu báo cáo đã có một trong sáu hình đã chèn trước đây, chỉ giữ một bản. Có thể thay ảnh cũ bằng ảnh tương ứng trong bộ này. Vị trí dưới đây căn cứ tên đề mục, không phụ thuộc số trang.

## 01_Fisher_Yates: Các bước xáo bốn câu

**Mức ưu tiên:** Nên chèn.

**Vị trí chèn:** Chương 2 → I. Sinh hoán vị và mất thứ tự → 1. Thuật toán Fisher–Yates; sau đoạn mô tả các lượt đổi chỗ.

**Chú thích để chép vào Word:** Hình [số hình]. Các bước xáo bốn câu bằng Fisher–Yates.

**Giải thích để chép vào Word:** Thuật toán xét từ phải sang trái. Sau khi đổi vị trí 4 với 2, vị trí 4 được cố định. Lượt tiếp theo chỉ chọn trong ba vị trí đầu. Đổi một vị trí với chính nó vẫn là một lựa chọn hợp lệ. Kết quả cuối là Q3, Q4, Q1, Q2.

**Nguồn ghi dưới hình:** Ví dụ minh họa do nhóm xây dựng; các lượt đổi được ấn định để giải thích thuật toán.

## 02_Khoang_cach_Hamming: Ma trận khoảng cách Hamming

**Mức ưu tiên:** Nên chèn.

**Vị trí chèn:** Chương 2 → III. Xây dựng bộ mã và đánh giá khoảng cách → 1. Phép dịch vòng và tìm kiếm tham lam; ngay sau ví dụ tạo mã.

**Chú thích để chép vào Word:** Hình [số hình]. Ma trận khoảng cách Hamming của bốn mã dịch vòng.

**Giải thích để chép vào Word:** Ô tại hàng 101, cột 102 bằng 4 vì hai mã khác nhau ở cả bốn vị trí. Các ô trên đường chéo bằng 0. Mọi ô ngoài đường chéo đều bằng 4, nên khoảng cách nhỏ nhất của bộ mã là 4.

**Nguồn ghi dưới hình:** Tính trực tiếp từ bộ mã 101–104 trong ví dụ của báo cáo; không phải số liệu N3.

## 03_So_do_ghe: Sơ đồ ghế và clique

**Mức ưu tiên:** Nên chèn.

**Vị trí chèn:** Chương 2 → IV. Gán mã đề theo sơ đồ phòng thi → 3. Cận dưới và độ cân bằng; sau lập luận đếm ghế trong khối.

**Chú thích để chép vào Word:** Hình [số hình]. Một phương án gán mã cho phòng 2 × 3 có một ghế hỏng, với ρ = 1.

**Giải thích để chép vào Word:** Bốn ghế trong khối nét đứt đôi một xung đột nên phải nhận bốn mã khác nhau. Hai ghế cùng mã 103 lệch nhau hai cột nên không xung đột. Phương án dùng bốn mã, bằng cận dưới clique, nên tối ưu về số mã. Đây là một phương án hợp lệ, không khẳng định thứ tự chạy cụ thể của DSATUR.

**Nguồn ghi dưới hình:** Ví dụ minh họa của báo cáo; quan hệ kề theo khoảng cách Chebyshev.

## 04_Anh_xa_khoa_cham: Ánh xạ câu và phương án

**Mức ưu tiên:** Nên chèn.

**Vị trí chèn:** Chương 3 → I. Tính đúng của quy trình chấm → 1. Ánh xạ câu hỏi và ánh xạ phương án; sau đoạn giới thiệu hai ánh xạ.

**Chú thích để chép vào Word:** Hình [số hình]. Ánh xạ câu hỏi và phương án trước–sau xáo.

**Giải thích để chép vào Word:** Mũi tên nối cùng một đối tượng trước và sau khi xáo. Việc đổi thứ tự câu xác định vị trí câu gốc trên đề in. Việc đổi phương án có thể làm nhãn đáp án đúng chuyển từ C sang D. Hệ thống cần lưu cả hai ánh xạ để chấm đúng và tổng hợp theo câu gốc.

**Nguồn ghi dưới hình:** Ví dụ minh họa; các giá trị phương án không đại diện cho toàn bộ ngân hàng.

## 05_Duong_cong_2PL: Đường cong xác suất đúng

**Mức ưu tiên:** Bổ sung nếu giữ phần 2PL.

**Vị trí chèn:** Chương 4 → II. Mô hình đáp ứng câu hỏi 2PL → 1. Xác suất trả lời đúng; ngay sau công thức xác suất.

**Chú thích để chép vào Word:** Hình [số hình]. Ảnh hưởng của độ khó b đến xác suất trả lời đúng khi a = 1.

**Giải thích để chép vào Word:** Giữ độ phân biệt bằng 1 và thay đổi độ khó thành −1, 0, 1. Khi năng lực bằng độ khó, xác suất trả lời đúng bằng 0,5. Đường cong có b lớn hơn dịch về bên phải, biểu thị cần năng lực cao hơn để đạt cùng xác suất đúng.

**Nguồn ghi dưới hình:** Tính từ công thức 2PL với tham số minh họa; không phải kết quả ước lượng.

## 06_Thong_tin_de_thi: Thông tin đề thi

**Mức ưu tiên:** Bổ sung nếu giữ phần 2PL.

**Vị trí chèn:** Chương 4 → II. Mô hình đáp ứng câu hỏi 2PL → 2. Thông tin của câu hỏi và đề thi; sau công thức tổng thông tin.

**Chú thích để chép vào Word:** Hình [số hình]. Hàm thông tin của đề 60 câu theo tham số mô phỏng.

**Giải thích để chép vào Word:** Ở vùng đường cong cao hơn, đề cung cấp nhiều thông tin hơn về năng lực theo mô hình 2PL. Đường cong này được cộng từ thông tin của 60 câu có tham số mô phỏng đã biết; không phải thông tin được ước lượng từ bài thi thực tế.

**Nguồn ghi dưới hình:** data/irt_true_params_60.csv; tính theo công thức Iᵢ(θ) = aᵢ²Pᵢ(θ)[1 − Pᵢ(θ)].

## 07_Tan_suat_bo_sinh: Tần suất sinh hoán vị

**Mức ưu tiên:** Nên chèn.

**Vị trí chèn:** Chương 6 → II. N2: Kiểm định tính đều của bộ sinh; sau bảng kiểm định và trước đoạn kết luận.

**Chú thích để chép vào Word:** Hình [số hình]. Tần suất sinh các hoán vị khi q = 4, với 100.000 mẫu cho mỗi bộ sinh.

**Giải thích để chép vào Word:** Mỗi cột ứng với một hoán vị theo thứ tự từ điển; đường đứt là tần suất kỳ vọng nếu phân phối đều. Fisher–Yates có 24 kết quả, còn MPP có 9 kết quả hợp lệ. Các cột dao động quanh mức kỳ vọng. Đây là minh họa từ mẫu hữu hạn, không phải chứng minh tính đều.

**Nguồn ghi dưới hình:** Tái lập cấu hình q = 4 theo scripts/run_all_experiments.py, seed 42; χ² tương ứng 18,5245 và 5,4402, khớp bảng N2 đã lưu.

## 08_So_ma_va_cac_can: Số mã và các cận

**Mức ưu tiên:** Nên chèn.

**Vị trí chèn:** Chương 6 → III. N3: Kích thước bộ mã tìm được; sau bảng số mã, trước phần giải thích trường hợp đạt tối ưu.

**Chú thích để chép vào Word:** Hình [số hình]. So sánh số mã tìm được với cận Gilbert–Varshamov và Singleton.

**Giải thích để chép vào Word:** Đường số mã tìm được nằm giữa hai cận. Tại các cấu hình d = q, số mã tìm được bằng cận Singleton nên đạt tối ưu. Ở cấu hình khác, khoảng cách tới cận trên còn lớn. Trục tung dùng thang logarit; hình không thể hiện thời gian chạy.

**Nguồn ghi dưới hình:** benchmarks/EXPERIMENT_SUMMARY.md; seed 42, tối đa 60 mã và 3.000 lượt thử.

## 09_RMSE_theo_co_mau: Sai số theo cỡ mẫu

**Mức ưu tiên:** Nên chèn.

**Vị trí chèn:** Chương 6 → IV. N4: Ước lượng 2PL và đối chiếu với mirt; sau bảng RMSE.

**Chú thích để chép vào Word:** Hình [số hình]. RMSE của các tham số theo cỡ mẫu trên đề 60 câu.

**Giải thích để chép vào Word:** Trong ba cấu hình đã đo, RMSE giảm khi số thí sinh tăng. Sai số năng lực θ giảm ít hơn sai số tham số câu a và b. Ba ô dùng chung giới hạn trục tung để dễ đối chiếu. Kết quả giới hạn trong dữ liệu mô phỏng, không bảo đảm xu hướng cho mọi dữ liệu thực.

**Nguồn ghi dưới hình:** benchmarks/EXPERIMENT_SUMMARY.md; dữ liệu mô phỏng, 60 câu.

## 10_Hieu_nang_ma_tran: Hiệu năng trước và sau cải tiến

**Mức ưu tiên:** Nên chèn.

**Vị trí chèn:** Chương 7 → II. Tận dụng tính đối xứng của ma trận khoảng cách; sau bảng kết quả đo thời gian.

**Chú thích để chép vào Word:** Hình [số hình]. Thời gian tính ma trận khoảng cách trước và sau cải tiến.

**Giải thích để chép vào Word:** Trung vị giảm từ 392,415 ms xuống 218,750 ms, tương đương khoảng 1,79 lần. Mỗi mẫu gồm 50 lần tính, không phải thời gian tạo một kỳ thi. IQR tương ứng là 49,115 ms và 34,211 ms; do không có đầy đủ mẫu đo trong bộ hình, biểu đồ chỉ thể hiện trung vị, không dựng boxplot.

**Nguồn ghi dưới hình:** Số liệu của lần đo được ghi ở Chương 7 bản báo cáo; 30 mẫu, mỗi mẫu 50 lần tính. Không trộn với lần đo lịch sử 2,04 lần.

## Lưu ý về số liệu

Hình 01–04 là minh họa toán học, không phải kết quả đo thời gian. Hình 05 là ví dụ lý thuyết; hình 06 dùng tham số thật của dữ liệu mô phỏng. Hình 07 được tái lập riêng ở q = 4 và có bảng tần suất CSV đi kèm. Hình 08–09 dùng kết quả đã lưu; hình 10 dùng lần đo 1,79 lần đã thống nhất trong báo cáo. Không có dữ liệu được tạo giả để làm đẹp biểu đồ.
