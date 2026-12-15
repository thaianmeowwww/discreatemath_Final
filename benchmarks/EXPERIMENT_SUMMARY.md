# Thực nghiệm ExamGen · seed 42

## N1. Sinh đề theo ma trận và chấm phiếu

3000 câu, 24 mã × 60 câu. Trung vị 17.521 ms, IQR 7.189 ms, tối đa 36.617 ms. Chấm đúng 500/500 phiếu mô phỏng.

## N2. 100.000 mẫu cho mỗi bộ sinh và mỗi q

Fisher–Yates q = 8 gộp 3 hoán vị liên tiếp để tần suất kỳ vọng đạt ít nhất 5. MPP q = 2 có một kết quả.

|q|Bộ sinh|Số trạng thái|Cỡ nhóm|χ²|p|
|---:|---|---:|---:|---:|---:|
|2|fisher_yates_shuffle|2|1|1.8318|0.175910|
|2|martinez_derangement|1|1|—|—|
|3|fisher_yates_shuffle|6|1|3.1352|0.679151|
|3|martinez_derangement|2|1|1.8318|0.175910|
|4|fisher_yates_shuffle|24|1|18.5245|0.728452|
|4|martinez_derangement|9|1|6.3309|0.610223|
|5|fisher_yates_shuffle|120|1|127.7432|0.275455|
|5|martinez_derangement|44|1|28.5018|0.956403|
|6|fisher_yates_shuffle|720|1|705.3488|0.634834|
|6|martinez_derangement|265|1|231.5966|0.925499|
|7|fisher_yates_shuffle|5040|1|5017.7744|0.581248|
|7|martinez_derangement|1854|1|1829.6151|0.646095|
|8|fisher_yates_shuffle|40320|3|13615.5776|0.140867|
|8|martinez_derangement|14833|1|14669.7698|0.826778|

## N3. Kích thước mã (giới hạn tìm kiếm 60 mã)

|q|d|GV|Tìm được|Singleton|
|---:|---:|---:|---:|---:|
|5|4|4|10|20|
|5|5|2|5|5|
|6|4|13|37|120|
|6|5|4|14|30|
|6|6|2|6|6|
|8|6|13|51|336|
|8|8|2|8|8|
|10|8|13|52|720|
|10|10|2|10|10|
|12|10|13|57|1320|
|12|12|2|12|12|

## N4. IRT 2PL

|S × q|RMSE a|RMSE b|RMSE θ|Số vòng EM|Hội tụ|
|---|---:|---:|---:|---:|---|
|500 × 60|0.1647533|0.1925936|0.3023959|111|True|
|1000 × 60|0.0957690|0.1152509|0.2856091|158|True|
|2000 × 60|0.0778923|0.0835875|0.2808177|146|True|

EM toàn bộ dữ liệu, 30 lần. Trung vị 0.3267 s, IQR 0.0336 s.

Đối chứng MAP cùng lưới và dung sai hội tụ 1e-7. Ngưỡng tuyệt đối 0,001.

|Lưới|Tham số|RMSE|Sai lệch lớn nhất|Đạt|
|---|---|---:|---:|---|
|gh21|a|0.000000153|0.000000447|True|
|gh21|b|0.000000301|0.000000418|True|
|gh21|θ|0.000000709|0.000002977|True|
|normal61|a|0.000000130|0.000000755|True|
|normal61|b|0.000001741|0.000001800|True|
|normal61|θ|0.000002298|0.000004937|True|

## Mở rộng

- HiGHS-MILP (van der Linden, 2005), sai lệch TIF tối đa 0.174843.
- Wollack, 20 phòng 4 × 5, FPR 0.0, FWER 0.0.
