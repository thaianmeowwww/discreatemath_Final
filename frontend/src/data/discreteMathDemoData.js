// src/data/discreteMathDemoData.js

export const DISCRETE_MATH_EXAM_META = {
  examTitle: 'KỲ THI ĐÁNH GIÁ NĂNG LỰC & HỌC PHẦN — TOÁN RỜI RẠC',
  subjectName: 'Toán rời rạc (Discrete Mathematics)',
  courseCode: 'MAT204',
  durationMinutes: 90,
  examDate: '2026-12-20',
};

/**
 * Cấu hình 5 phòng thi mẫu (mỗi phòng 21–24 chỗ ngồi khả dụng, tổng 112 thí sinh)
 */
export const DISCRETE_MATH_ROOMS = [
  {
    roomId: 'P01',
    roomName: 'Phòng 101 - Giảng đường B1',
    rows: 4,
    cols: 6, // 24 ghế - 1 ghế hỏng = 23 thí sinh
    radius: 1,
    brokenSeats: ['1-2'],
  },
  {
    roomId: 'P02',
    roomName: 'Phòng 102 - Giảng đường B1',
    rows: 4,
    cols: 6, // 24 ghế - 2 ghế hỏng = 22 thí sinh
    radius: 1,
    brokenSeats: ['0-4', '3-1'],
  },
  {
    roomId: 'P03',
    roomName: 'Phòng 201 - Giảng đường B1',
    rows: 4,
    cols: 6, // 24 ghế nguyên vẹn = 24 thí sinh
    radius: 1,
    brokenSeats: [],
  },
  {
    roomId: 'P04',
    roomName: 'Phòng 202 - Giảng đường B1',
    rows: 5,
    cols: 5, // 25 ghế - 3 ghế hỏng = 22 thí sinh
    radius: 1,
    brokenSeats: ['1-1', '2-3', '4-0'],
  },
  {
    roomId: 'P05',
    roomName: 'Phòng 301 - Khu thí nghiệm C2',
    rows: 4,
    cols: 6, // 24 ghế - 3 ghế hỏng = 21 thí sinh
    radius: 1,
    brokenSeats: ['0-0', '2-2', '3-5'],
  },
];

/**
 * Ngân hàng 20 câu hỏi Toán rời rạc xuyên suốt (4 dạng: abcd, tf4, short, essay)
 */
export const DISCRETE_MATH_QUESTIONS = [
  // --- NHÓM 1: TRẮC NGHIỆM ABCD (8 câu) ---
  {
    id: 'DM01',
    part: 1,
    mode: 'abcd',
    typeLabel: 'Trắc nghiệm ABCD',
    topic: 'Logic & Chứng minh',
    level: 'Nhận biết',
    content: 'Mệnh đề phủ định của mệnh đề "∀x ∈ ℝ, x² + 1 > 0" là mệnh đề nào sau đây?',
    options: [
      '∃x ∈ ℝ, x² + 1 ≤ 0',
      '∀x ∈ ℝ, x² + 1 ≤ 0',
      '∃x ∈ ℝ, x² + 1 < 0',
      '¬∃x ∈ ℝ, x² + 1 > 0',
    ],
    answer: 'A',
    aParam: 0.95,
    bParam: -1.15,
    cParam: 0.25,
  },
  {
    id: 'DM02',
    part: 1,
    mode: 'abcd',
    typeLabel: 'Trắc nghiệm ABCD',
    topic: 'Tổ hợp & Hoán vị',
    level: 'Thông hiểu',
    content: 'Số chỉnh hợp chập 3 của 6 phần tử phân biệt A(6, 3) bằng bao nhiêu?',
    options: ['20', '120', '216', '720'],
    answer: 'B',
    aParam: 1.05,
    bParam: -0.75,
    cParam: 0.25,
  },
  {
    id: 'DM03',
    part: 1,
    mode: 'abcd',
    typeLabel: 'Trắc nghiệm ABCD',
    topic: 'Lý thuyết Đồ thị',
    level: 'Nhận biết',
    content: 'Theo định lý bắt tay trong lý thuyết đồ thị, tổng bậc của tất cả các đỉnh trong một đơn đồ thị vô hướng có m cạnh bằng:',
    options: ['m', 'm / 2', '2m', 'm(m - 1)'],
    answer: 'C',
    aParam: 1.0,
    bParam: -0.95,
    cParam: 0.25,
  },
  {
    id: 'DM04',
    part: 1,
    mode: 'abcd',
    typeLabel: 'Trắc nghiệm ABCD',
    topic: 'Quan hệ & Hàm',
    level: 'Thông hiểu',
    content: 'Cho tập A = {1, 2, 3}. Quan hệ R trên A được gọi là phản xạ nếu với mọi x ∈ A:',
    options: [
      '(x, y) ∈ R ⇒ (y, x) ∈ R',
      '(x, y) ∈ R và (y, z) ∈ R ⇒ (x, z) ∈ R',
      '(x, y) ∈ R và (y, x) ∈ R ⇒ x = y',
      '(x, x) ∈ R',
    ],
    answer: 'D',
    aParam: 1.1,
    bParam: -0.5,
    cParam: 0.25,
  },
  {
    id: 'DM05',
    part: 1,
    mode: 'abcd',
    typeLabel: 'Trắc nghiệm ABCD',
    topic: 'Đại số Boolean',
    level: 'Thông hiểu',
    content: 'Theo định lý De Morgan trong đại số Boolean, biểu thức (x + y)\' tương đương với:',
    options: ['x\' · y\'', 'x\' + y\'', 'x · y', 'x + y\''],
    answer: 'A',
    aParam: 1.2,
    bParam: -0.35,
    cParam: 0.25,
  },
  {
    id: 'DM06',
    part: 1,
    mode: 'abcd',
    typeLabel: 'Trắc nghiệm ABCD',
    topic: 'Tổ hợp & Hoán vị',
    level: 'Vận dụng',
    content: 'Số hoán vị mất thứ tự (derangement) của 4 phần tử D₄ bằng bao nhiêu?',
    options: ['6', '9', '11', '14'],
    answer: 'B',
    aParam: 1.35,
    bParam: 0.25,
    cParam: 0.25,
  },
  {
    id: 'DM07',
    part: 1,
    mode: 'abcd',
    typeLabel: 'Trắc nghiệm ABCD',
    topic: 'Lý thuyết Đồ thị',
    level: 'Vận dụng',
    content: 'Một cây (Tree) có n đỉnh (n ≥ 1) luôn có số cạnh đúng bằng:',
    options: ['n', 'n + 1', 'n - 1', '2n - 2'],
    answer: 'C',
    aParam: 1.25,
    bParam: 0.1,
    cParam: 0.25,
  },
  {
    id: 'DM08',
    part: 1,
    mode: 'abcd',
    typeLabel: 'Trắc nghiệm ABCD',
    topic: 'Lý thuyết Đồ thị',
    level: 'Vận dụng cao',
    content: 'Đồ thị lưỡng phân đầy đủ K_{3,3} có tính chất nào sau đây?',
    options: [
      'Là đồ thị phẳng',
      'Có chu trình Euler',
      'Có chu trình Hamilton',
      'Không phải đồ thị phẳng (theo định lý Kuratowski)',
    ],
    answer: 'D',
    aParam: 1.55,
    bParam: 1.05,
    cParam: 0.25,
  },

  // --- NHÓM 2: ĐÚNG / SAI 4 Ý (4 câu) ---
  {
    id: 'DM09',
    part: 2,
    mode: 'tf4',
    typeLabel: 'Đúng / Sai (4 ý)',
    topic: 'Lý thuyết Đồ thị',
    level: 'Thông hiểu',
    content: 'Cho đồ thị vô hướng liên thông G có 6 đỉnh và 8 cạnh. Xét tính đúng/sai của các phát biểu sau:',
    subStatements: [
      'G là một cây vì số cạnh lớn hơn số đỉnh.',
      'Số chu trình cơ sở (cyclomatic number) của G bằng 3.',
      'Nếu xóa đi 1 cạnh thuộc chu trình của G thì đồ thị thu được vẫn liên thông.',
      'G luôn tồn tại đường đi Euler vì có 6 đỉnh.',
    ],
    subAnswers: ['Sai', 'Đúng', 'Đúng', 'Sai'],
    answer: 'a-S, b-Đ, c-Đ, d-S',
    aParam: 1.3,
    bParam: 0.05,
    cParam: 0.06,
  },
  {
    id: 'DM10',
    part: 2,
    mode: 'tf4',
    typeLabel: 'Đúng / Sai (4 ý)',
    topic: 'Tổ hợp & Hoán vị',
    level: 'Vận dụng',
    content: 'Một lớp có 5 nam và 4 nữ xếp thành một hàng ngang. Xét tính đúng/sai của các mệnh đề sau:',
    subStatements: [
      'Tổng số cách xếp hàng là 9!.',
      'Số cách xếp sao cho 4 bạn nữ luôn đứng cạnh nhau là 6! · 4!.',
      'Số cách xếp sao cho không có 2 bạn nữ nào đứng cạnh nhau là 5! · A(6, 4).',
      'Xác suất để hai đầu hàng đều là nam lớn hơn 0,35.',
    ],
    subAnswers: ['Đúng', 'Đúng', 'Đúng', 'Sai'],
    answer: 'a-Đ, b-Đ, c-Đ, d-S',
    aParam: 1.4,
    bParam: 0.4,
    cParam: 0.06,
  },
  {
    id: 'DM11',
    part: 2,
    mode: 'tf4',
    typeLabel: 'Đúng / Sai (4 ý)',
    topic: 'Quan hệ & Hàm',
    level: 'Vận dụng',
    content: 'Cho quan hệ hai ngôi R trên tập X = {a, b, c}. Xét tính đúng/sai của các nhận định sau:',
    subStatements: [
      'Quan hệ tương đương thỏa mãn cả 3 tính chất: phản xạ, đối xứng và bắc cầu.',
      'Mọi quan hệ tương đương trên X đều phân hoạch X thành các lớp tương đương đôi một rời nhau.',
      'Quan hệ thứ tự toàn phần luôn có phần tử nhỏ nhất duy nhất trên mọi tập hữu hạn khác rỗng.',
      'Số quan hệ phản xạ trên tập có n phần tử bằng 2ⁿ.',
    ],
    subAnswers: ['Đúng', 'Đúng', 'Đúng', 'Sai'],
    answer: 'a-Đ, b-Đ, c-Đ, d-S',
    aParam: 1.28,
    bParam: 0.2,
    cParam: 0.06,
  },
  {
    id: 'DM12',
    part: 2,
    mode: 'tf4',
    typeLabel: 'Đúng / Sai (4 ý)',
    topic: 'Đại số Boolean',
    level: 'Vận dụng cao',
    content: 'Xét hàm Boolean f(x, y, z) = Σm(1, 3, 5, 7) trên 3 biến nhị phân. Xét tính đúng/sai của các ý sau:',
    subStatements: [
      'Hàm f có 4 minterm trong dạng tuyển chuẩn tắc.',
      'Sau khi rút gọn bằng bìa Karnaugh, f(x, y, z) = z.',
      'Giá trị của f tại (x, y, z) = (1, 0, 0) bằng 1.',
      'Hàm đối ngẫu của z là chính z.',
    ],
    subAnswers: ['Đúng', 'Đúng', 'Sai', 'Đúng'],
    answer: 'a-Đ, b-Đ, c-S, d-Đ',
    aParam: 1.5,
    bParam: 0.75,
    cParam: 0.06,
  },

  // --- NHÓM 3: TRẢ LỜI NGẮN (5 câu) ---
  {
    id: 'DM13',
    part: 3,
    mode: 'short',
    typeLabel: 'Trả lời ngắn',
    topic: 'Tổ hợp & Hoán vị',
    level: 'Thông hiểu',
    content: 'Có bao nhiêu cách chọn 3 bạn từ nhóm 8 sinh viên để lập đội tuyển Olympic Tin học?',
    options: [],
    answer: '56',
    aParam: 1.22,
    bParam: -0.2,
    cParam: 0.0,
  },
  {
    id: 'DM14',
    part: 3,
    mode: 'short',
    typeLabel: 'Trả lời ngắn',
    topic: 'Tổ hợp & Hoán vị',
    level: 'Vận dụng',
    content: 'Tìm số nghiệm nguyên không âm của phương trình x₁ + x₂ + x₃ + x₄ = 7.',
    options: [],
    answer: '120',
    aParam: 1.38,
    bParam: 0.35,
    cParam: 0.0,
  },
  {
    id: 'DM15',
    part: 3,
    mode: 'short',
    typeLabel: 'Trả lời ngắn',
    topic: 'Lý thuyết Đồ thị',
    level: 'Vận dụng',
    content: 'Đồ thị đầy đủ K₇ có bao nhiêu cạnh?',
    options: [],
    answer: '21',
    aParam: 1.3,
    bParam: 0.0,
    cParam: 0.0,
  },
  {
    id: 'DM16',
    part: 3,
    mode: 'short',
    typeLabel: 'Trả lời ngắn',
    topic: 'Quan hệ & Hàm',
    level: 'Vận dụng cao',
    content: 'Cho tập A có 4 phần tử và tập B có 3 phần tử. Số toàn ánh từ A lên B là bao nhiêu?',
    options: [],
    answer: '36',
    aParam: 1.6,
    bParam: 0.95,
    cParam: 0.0,
  },
  {
    id: 'DM17',
    part: 3,
    mode: 'short',
    typeLabel: 'Trả lời ngắn',
    topic: 'Tổ hợp & Hoán vị',
    level: 'Vận dụng cao',
    content: 'Số mất thứ tự D₅ của 5 phần tử là bao nhiêu?',
    options: [],
    answer: '44',
    aParam: 1.52,
    bParam: 0.85,
    cParam: 0.0,
  },

  // --- NHÓM 4: TỰ LUẬN (3 câu) ---
  {
    id: 'DM18',
    part: 4,
    mode: 'essay',
    typeLabel: 'Tự luận',
    topic: 'Logic & Chứng minh',
    level: 'Vận dụng',
    content: 'Chứng minh bằng phương pháp quy nạp toán học rằng với mọi số nguyên dương n ≥ 1, tổng 1³ + 2³ + ... + n³ = [n(n + 1)/2]².',
    options: [],
    answer: 'Kiểm tra cơ sở n = 1; giả thiết quy nạp đúng với n = k; chứng minh đẳng thức đúng với k + 1.',
    aParam: 1.35,
    bParam: 0.3,
    cParam: 0.0,
  },
  {
    id: 'DM19',
    part: 4,
    mode: 'essay',
    typeLabel: 'Tự luận',
    topic: 'Lý thuyết Đồ thị',
    level: 'Vận dụng cao',
    content: 'Trình bày thuật toán Dijkstra tìm đường đi ngắn nhất từ đỉnh nguồn s trên đồ thị có trọng số không âm và minh họa qua 3 bước lặp đầu.',
    options: [],
    answer: 'Khởi tạo nhãn d(s)=0, d(v)=∞; chọn đỉnh chưa xét có nhãn nhỏ nhất; cập nhật lân cận.',
    aParam: 1.5,
    bParam: 0.7,
    cParam: 0.0,
  },
  {
    id: 'DM20',
    part: 4,
    mode: 'essay',
    typeLabel: 'Tự luận',
    topic: 'Tổ hợp & Hoán vị',
    level: 'Vận dụng cao',
    content: 'Phát biểu nguyên lý Bù - Trừ (Inclusion-Exclusion) cho n tập hữu hạn và áp dụng tính số số nguyên dương ≤ 100 không chia hết cho 2, 3 hoặc 5.',
    options: [],
    answer: 'Số lượng = 100 - (50 + 33 + 20) + (16 + 10 + 6) - 3 = 26 số.',
    aParam: 1.62,
    bParam: 1.1,
    cParam: 0.0,
  },
];

/**
 * Sinh danh sách 112 thí sinh (chia đều cho 5 phòng thi P01..P05)
 */
const LAST = ['Nguyễn', 'Trần', 'Lê', 'Phạm', 'Hoàng', 'Vũ', 'Đặng', 'Bùi', 'Đỗ', 'Ngô', 'Dương', 'Lý'];
const MID = ['Văn', 'Thị', 'Minh', 'Hoàng', 'Thu', 'Đức', 'Quốc', 'Ngọc', 'Thanh', 'Hữu', 'Gia', 'Bảo'];
const FIRST = ['An', 'Bình', 'Chi', 'Dũng', 'Giang', 'Hà', 'Huy', 'Khánh', 'Linh', 'Nam', 'Phương', 'Trang', 'Quân', 'Lan', 'Tùng', 'Mai'];

export const DISCRETE_MATH_STUDENTS = Array.from({ length: 112 }, (_, idx) => {
  // Xác định phòng thi dựa theo sức chứa từng phòng (23, 22, 24, 22, 21)
  let roomId = 'P01';
  if (idx >= 91) roomId = 'P05';
  else if (idx >= 69) roomId = 'P04';
  else if (idx >= 45) roomId = 'P03';
  else if (idx >= 23) roomId = 'P02';

  const u1 = (((idx * 17 + 11) % 97) + 1) / 98;
  const u2 = (((idx * 31 + 7) % 89) + 1) / 90;
  const rawTheta = Math.sqrt(-2 * Math.log(u1)) * Math.cos(2 * Math.PI * u2);
  const theta = Number(Math.max(-2.8, Math.min(2.8, rawTheta)).toFixed(2));

  return {
    studentId: `2601${String(1001 + idx)}`,
    fullName: `${LAST[idx % LAST.length]} ${MID[(idx * 3 + 1) % MID.length]} ${FIRST[(idx * 5 + 2) % FIRST.length]}`,
    roomId,
    theta,
  };
});