# Kết quả thực nghiệm tự động ExamGen (SEED = 20261217)

## N1. Quy mô & Tốc độ sinh 24 mã đề (60 câu, 30 lần lặp)
- Ngân hàng câu hỏi: **3000** câu
- Sinh 24 mã đề (d_min = 60): **Median = 2.836 ms | IQR = 0.03 ms** (Mục tiêu < 10.000 ms)

## N2. Kiểm định Chi-bình phương tính đều
- Fisher-Yates (q=4, 24.000 mẫu): chi2 = **35.188** (df = 23)
- MPP Derangement (q=4, 9.000 mẫu): chi2 = **2.706** (df = 8)
- Lấy mẫu loại bỏ q=4: trung bình **2.715** lần thử (lý thuyết: 2.667)

## N3. Bảng cỡ mã hoán vị so với cận GV và Singleton
| q | d | Cận dưới GV | Cỡ mã tìm được | Cận trên Singleton |
|---:|---:|---:|---:|---:|
| 5 | 4 | 4 | 13 | 20 |
| 5 | 5 | 2 | 5 | 5 |
| 6 | 4 | 13 | 41 | 120 |
| 6 | 5 | 4 | 12 | 30 |
| 6 | 6 | 2 | 6 | 6 |
| 8 | 6 | 13 | 50 | 336 |
| 8 | 8 | 2 | 8 | 8 |
| 10 | 8 | 13 | 53 | 720 |
| 10 | 10 | 2 | 10 | 10 |
| 12 | 10 | 13 | 57 | 1320 |
| 12 | 12 | 2 | 12 | 12 |

## N4. IRT 2PL (RMSE giảm theo cỡ mẫu M)
| Cỡ mẫu M | RMSE(a) | RMSE(b) | Thời gian (s) |
|---:|---:|---:|---:|
| 500 | 0.1568 | 0.1338 | 1.06 |
| 1000 | 0.1208 | 0.1176 | 1.83 |
| 2000 | 0.0845 | 0.0915 | 3.6 |

## Mở rộng 1: Lắp ráp đề song song MILP (van der Linden, 2005)
- Bộ giải: **HiGHS-MILP (van der Linden, 2005)**
- Sai lệch TIF cực đại (UB): **0.044127** | LB: **0.044127** | Gap: **0.0**

## Mở rộng 2: Chỉ số sao chép omega (Wollack, 1997) – Tỷ lệ báo động giả dưới H0
- Phòng 4x5, 20 lần lặp, alpha = 0.01 (Bonferroni)
- Tổng cạnh kiểm định: 1100 | Edge FPR: **0.0** | FWER: **0.0**
