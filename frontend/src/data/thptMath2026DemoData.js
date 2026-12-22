// Bộ câu hỏi luyện tập do dự án biên soạn theo cấu trúc đề Toán THPT 2026
// trong tài liệu người dùng cung cấp. Đây không phải đề thi chính thức.
const mc = (id, content, options, answer, topic = 'Toán') => ({
  id, part: 1, mode: 'abcd', typeLabel: 'Trắc nghiệm nhiều lựa chọn', topic,
  level: 'Luyện tập', content, options, answer,
});

const tf = (id, content, subStatements, subAnswers, topic = 'Toán') => ({
  id, part: 2, mode: 'tf4', typeLabel: 'Đúng / Sai (4 ý)', topic,
  level: 'Luyện tập', content, subStatements, subAnswers,
  answer: subAnswers.map((value, index) => `${'abcd'[index]}-${value === 'Đúng' ? 'Đ' : 'S'}`).join(' '),
});

const short = (id, content, answer, topic = 'Toán') => ({
  id, part: 3, mode: 'short', typeLabel: 'Trả lời ngắn', topic,
  level: 'Luyện tập', content, options: [], answer: String(answer),
});

export const THPT_MATH_2026_META = {
  subjectName: 'Toán',
  examTitle: 'ĐỀ LUYỆN TẬP THEO CẤU TRÚC TỐT NGHIỆP THPT 2026',
  durationMinutes: 90,
};

export const THPT_MATH_2026_QUESTIONS = [
  mc('TH26-M01', 'Nghiệm của phương trình log₃(x − 1) = 1 là', ['x = 5', 'x = 3', 'x = 2', 'x = 4'], 'D', 'Hàm số và phương trình'),
  mc('TH26-M02', 'Trong hình lập phương ABCD.A′B′C′D′, vectơ nào bằng vectơ AB?', ['CD', 'D′C′', 'AA′', 'AD'], 'B', 'Hình học không gian'),
  mc('TH26-M03', 'Hai biến cố độc lập A, B có P(A)=0,5 và P(B)=0,4. Tính P(A∩B).', ['0,9', '0,1', '0,2', '0,8'], 'C', 'Xác suất'),
  mc('TH26-M04', 'Đồ thị hàm số có tiệm cận ngang y = −2. Phương trình tiệm cận ngang là', ['x = −2', 'y = 1', 'y = −2', 'x = 1'], 'C', 'Hàm số và đồ thị'),
  mc('TH26-M05', 'Biết ∫f(x)dx = sin x + C. Khi đó ∫[3 + f(x)]dx bằng', ['3x + cos x + C', '3x + sin x + C', '3x − cos x + C', '3x − sin x + C'], 'B', 'Nguyên hàm'),
  mc('TH26-M06', 'Có 42 số liệu chia nhóm [10;20), [20;30), [30;40), [40;50), [50;60), [60;70) với tần số lần lượt 4, 8, 14, 7, 4, 5. Trung vị thuộc nhóm nào?', ['[50;60)', '[60;70)', '[30;40)', '[40;50)'], 'C', 'Thống kê'),
  mc('TH26-M07', 'Cấp số cộng có u₁ = 5 và công sai d = −1. Giá trị u₂ là', ['5', '4', '−4', '−5'], 'B', 'Dãy số'),
  mc('TH26-M08', 'Cho f′(x)=x và g′(x)=x². Đạo hàm của f(x)+g(x) là', ['x + x²', '1 + 2x', '1 + x²', '3x'], 'A', 'Đạo hàm'),
  mc('TH26-M09', 'Trong không gian, A(1;5;1), B(3;3;1). Tọa độ vectơ AB là', ['(4;8;2)', '(2;4;1)', '(2;−2;0)', '(−2;2;0)'], 'C', 'Hình học không gian'),
  mc('TH26-M10', 'Cặp số nào thỏa mãn đồng thời x+y−3<0 và x−y+1>0?', ['(0;2)', '(1;2)', '(−1;1)', '(1;0)'], 'D', 'Bất phương trình'),
  mc('TH26-M11', 'Hàm số F(x)=4x³ là một nguyên hàm của hàm số nào?', ['12x²', '4x⁴', '3x²', 'x⁴'], 'A', 'Nguyên hàm'),
  mc('TH26-M12', 'Cấp số nhân có số hạng đầu u₁ và công bội q. Số hạng u₄ bằng', ['u₁q³', 'u₁q⁴', 'u₁+3q', 'u₁+4q'], 'A', 'Dãy số'),

  tf('TH26-T01', 'Cho f(x)=x³/3−5x²+9x+8. Xét tính đúng hoặc sai của từng ý.', [
    'Đạo hàm của hàm số là f′(x)=x²−10x+9.',
    'Phương trình f′(x)=0 có hai nghiệm 1 và 9.',
    'Hàm số nghịch biến trên khoảng (1;9).',
    'Giá trị cực tiểu của hàm số bằng 37/3.',
  ], ['Đúng', 'Đúng', 'Đúng', 'Sai'], 'Khảo sát hàm số'),
  tf('TH26-T02', 'Xét hàm số y=x²−4x+1 trên tập số thực.', [
    'Đạo hàm là y′=2x−4.',
    'Đồ thị có đỉnh tại điểm (2;−3).',
    'Hàm số nghịch biến trên khoảng (−∞;2).',
    'Phương trình y=0 có hai nghiệm phân biệt.',
  ], ['Đúng', 'Đúng', 'Đúng', 'Đúng'], 'Hàm số và đồ thị'),
  tf('TH26-T03', 'Một hộp có 3 viên bi đỏ và 2 viên bi xanh. Lấy ngẫu nhiên lần lượt 2 viên, không hoàn lại.', [
    'Có tất cả 10 cặp viên bi không xét thứ tự.',
    'Xác suất lấy được hai viên đỏ là 3/10.',
    'Xác suất lấy được hai viên cùng màu là 2/5.',
    'Xác suất viên đầu đỏ và viên sau xanh là 3/10.',
  ], ['Đúng', 'Đúng', 'Đúng', 'Đúng'], 'Xác suất'),
  tf('TH26-T04', 'Một cấp số cộng có u₁=2 và công sai d=3.', [
    'Số hạng thứ năm bằng 14.',
    'Số hạng tổng quát là uₙ=3n−1.',
    'Tổng 10 số hạng đầu bằng 155.',
    'Dãy số này là cấp số nhân.',
  ], ['Đúng', 'Đúng', 'Đúng', 'Sai'], 'Dãy số'),

  short('TH26-S01', 'Bảng ghép nhóm có các khoảng [10;20), [20;30), [30;40), [40;50), [50;60), [60;70) với tần số 4, 8, 14, 7, 4, 5. Ước lượng trung vị theo công thức trung vị của số liệu ghép nhóm.', '36,43', 'Thống kê'),
  short('TH26-S02', 'Một cấp số cộng có u₁=5, công sai d=−1. Tính u₂.', '4', 'Dãy số'),
  short('TH26-S03', 'Một cơ sở bán rau có giá/kg không đổi. Ba ngày ghi nhận (rau muống, bí xanh, cà chua; tổng nghìn đồng) lần lượt là (19,14,10;600), (20,12,8;540), (25,12,7;570). Ngày thứ Bảy bán (50,25,20) kg tương ứng. Tính tổng tiền, đơn vị nghìn đồng.', '1275', 'Hệ phương trình'),
  short('TH26-S04', 'Một khối tròn xoay được tạo khi quay nửa trên elip x²/1,5²+y²=1 quanh trục Ox. Khoan xuyên theo trục một lỗ hình trụ bán kính 0,2. Tính thể tích phần còn lại, làm tròn đến hai chữ số thập phân.', '5,91', 'Tích phân và thể tích'),
  short('TH26-S05', 'Chi phí C(x)=0,001x³+30x+10 và doanh thu R(x)=60x, đơn vị triệu đồng, với 1≤x≤200. Tính lợi nhuận lớn nhất.', '1990', 'Ứng dụng đạo hàm'),
  short('TH26-S06', 'Cấp số nhân có u₁=3, công bội q=2. Tính u₄.', '24', 'Dãy số'),
];
