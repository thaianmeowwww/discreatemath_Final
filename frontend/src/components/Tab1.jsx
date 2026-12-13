// src/components/Tab1.jsx
import React, { useState, useEffect } from 'react';
import {
  ArrowRight,
  Shuffle,
  LayoutGrid,
  LineChart,
  FileText,
  Play,
  Pause,
  GraduationCap,
  Users,
  Sparkles,
  CheckCircle2,
} from 'lucide-react';
import { countDerangements } from '../core/examgenCore';

/* Minh họa thực tế 1: Đổi thứ tự câu hỏi giữa các mã đề để tránh nhìn bài nhau */
function PracticalShuffleDemo() {
  const [codeIdx, setCodeIdx] = useState(0);

  useEffect(() => {
    const timer = setInterval(() => {
      setCodeIdx((prev) => (prev + 1) % 3);
    }, 1900);
    return () => clearInterval(timer);
  }, []);

  const variants = [
    {
      code: 'Mã 101',
      tag: 'Bản gốc',
      rows: [
        { slot: 'Câu 1', orig: 'Câu 1 • Hàm số', pill: 'bg-violet-100 text-violet-800' },
        { slot: 'Câu 2', orig: 'Câu 2 • Xác suất', pill: 'bg-teal-100 text-teal-800' },
        { slot: 'Câu 3', orig: 'Câu 3 • Đồ thị', pill: 'bg-sky-100 text-sky-800' },
        { slot: 'Câu 4', orig: 'Câu 4 • Tổ hợp', pill: 'bg-amber-100 text-amber-800' },
      ],
    },
    {
      code: 'Mã 102',
      tag: 'Đã tráo',
      rows: [
        { slot: 'Câu 1', orig: 'Câu 3 • Đồ thị', pill: 'bg-sky-100 text-sky-800' },
        { slot: 'Câu 2', orig: 'Câu 1 • Hàm số', pill: 'bg-violet-100 text-violet-800' },
        { slot: 'Câu 3', orig: 'Câu 4 • Tổ hợp', pill: 'bg-amber-100 text-amber-800' },
        { slot: 'Câu 4', orig: 'Câu 2 • Xác suất', pill: 'bg-teal-100 text-teal-800' },
      ],
    },
    {
      code: 'Mã 103',
      tag: 'Đã tráo',
      rows: [
        { slot: 'Câu 1', orig: 'Câu 4 • Tổ hợp', pill: 'bg-amber-100 text-amber-800' },
        { slot: 'Câu 2', orig: 'Câu 2 • Xác suất', pill: 'bg-teal-100 text-teal-800' },
        { slot: 'Câu 3', orig: 'Câu 1 • Hàm số', pill: 'bg-violet-100 text-violet-800' },
        { slot: 'Câu 4', orig: 'Câu 3 • Đồ thị', pill: 'bg-sky-100 text-sky-800' },
      ],
    },
  ];

  const current = variants[codeIdx];

  return (
    <div className="p-5 rounded-2xl bg-white border border-slate-200/80 shadow-xs space-y-3.5">
      <div className="flex items-center justify-between">
        <div>
          <div className="text-xs font-bold text-slate-900">Tráo đề chống nhìn bài</div>
          <div className="text-[11px] text-slate-500">Hai bạn ngồi cạnh nhau nhận thứ tự khác</div>
        </div>
        <span className="px-2.5 py-1 rounded-full bg-violet-100 text-violet-800 text-[11px] font-semibold">
          {current.code} • {current.tag}
        </span>
      </div>

      <div className="space-y-2">
        {current.rows.map((r) => (
          <div
            key={r.slot}
            className="flex items-center justify-between px-3 py-2 rounded-xl bg-slate-50/90 border border-slate-200/60 transition-all duration-500"
          >
            <span className="text-xs font-semibold text-slate-700">{r.slot}</span>
            <span className={`px-2.5 py-0.5 rounded-full text-[11px] font-medium ${r.pill}`}>
              {r.orig}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

/* Minh họa thực tế 2: Sắp xếp chỗ ngồi trong phòng thi */
function PracticalSeatingDemo() {
  const [activeSeat, setActiveSeat] = useState(4);
  const seats = [1, 4, 7];

  useEffect(() => {
    const timer = setInterval(() => {
      setActiveSeat((prev) => {
        const i = seats.indexOf(prev);
        return seats[(i + 1) % seats.length];
      });
    }, 1700);
    return () => clearInterval(timer);
  }, []);

  const grid = [
    { id: 0, code: '101', name: 'Lan' },
    { id: 1, code: '102', name: 'Minh' },
    { id: 2, code: '103', name: 'An' },
    { id: 3, code: '104', name: 'Hà' },
    { id: 4, code: '101', name: 'Nam' },
    { id: 5, code: '102', name: 'Vy' },
    { id: 6, code: '103', name: 'Đức' },
    { id: 7, code: '104', name: 'Mai' },
    { id: 8, code: '101', name: 'Khoa' },
  ];

  const aRow = Math.floor(activeSeat / 3);
  const aCol = activeSeat % 3;

  return (
    <div className="p-5 rounded-2xl bg-white border border-slate-200/80 shadow-xs space-y-3.5">
      <div className="flex items-center justify-between">
        <div>
          <div className="text-xs font-bold text-slate-900">Xếp chỗ trong phòng</div>
          <div className="text-[11px] text-slate-500">Ghế quanh chỗ đang chọn ưu tiên mã khác</div>
        </div>
        <span className="px-2.5 py-1 rounded-full bg-teal-100 text-teal-800 text-[11px] font-semibold">
          Sơ đồ bàn ghế
        </span>
      </div>

      <div className="grid grid-cols-3 gap-2">
        {grid.map((g) => {
          const r = Math.floor(g.id / 3);
          const c = g.id % 3;
          const isFocus = g.id === activeSeat;
          const isNeighbor = !isFocus && Math.max(Math.abs(r - aRow), Math.abs(c - aCol)) <= 1;

          return (
            <div
              key={g.id}
              className={`p-2 rounded-xl border text-center transition-all duration-300 ${
                isFocus
                  ? 'bg-violet-600 text-white border-violet-600 scale-105 shadow-xs'
                  : isNeighbor
                  ? 'bg-teal-50 text-teal-900 border-teal-300'
                  : 'bg-slate-50 text-slate-700 border-slate-200/70'
              }`}
            >
              <div className="text-[11px] font-bold">{g.name}</div>
              <div
                className={`text-[10px] font-medium mt-0.5 ${
                  isFocus ? 'text-violet-100' : 'text-slate-500'
                }`}
              >
                Mã {g.code}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

/* Minh họa thực tế 3: Đánh giá câu dễ - câu khó & lực học */
function PracticalInsightDemo() {
  const [levelIdx, setLevelIdx] = useState(1);

  useEffect(() => {
    const timer = setInterval(() => {
      setLevelIdx((prev) => (prev + 1) % 3);
    }, 1800);
    return () => clearInterval(timer);
  }, []);

  const profiles = [
    { label: 'Cần ôn thêm', pct: '42%', bar: 'w-5/12', tone: 'bg-amber-500' },
    { label: 'Khá vững', pct: '74%', bar: 'w-9/12', tone: 'bg-teal-500' },
    { label: 'Nắm chắc bài', pct: '92%', bar: 'w-11/12', tone: 'bg-violet-600' },
  ];

  const cur = profiles[levelIdx];

  return (
    <div className="p-5 rounded-2xl bg-white border border-slate-200/80 shadow-xs space-y-3.5">
      <div className="flex items-center justify-between">
        <div>
          <div className="text-xs font-bold text-slate-900">Đọc kết quả sau kiểm tra</div>
          <div className="text-[11px] text-slate-500">Biết ngay phần nào đang làm tốt hoặc còn hổng</div>
        </div>
        <span className="px-2.5 py-1 rounded-full bg-sky-100 text-sky-800 text-[11px] font-semibold">
          {cur.pct}
        </span>
      </div>

      <div className="p-3 rounded-xl bg-slate-50 border border-slate-200/60 space-y-2">
        <div className="flex items-center justify-between text-xs">
          <span className="font-semibold text-slate-800">{cur.label}</span>
          <span className="text-[11px] text-slate-500">Mức độ nắm kiến thức</span>
        </div>
        <div className="w-full h-2.5 rounded-full bg-slate-200 overflow-hidden">
          <div
            className={`h-full rounded-full ${cur.tone} ${cur.bar} transition-all duration-500`}
          />
        </div>
      </div>

      <div className="grid grid-cols-3 gap-1.5 text-center text-[11px]">
        {profiles.map((p, i) => (
          <div
            key={p.label}
            className={`py-1.5 px-2 rounded-lg border font-medium transition ${
              i === levelIdx
                ? 'bg-violet-50 border-violet-300 text-violet-900 font-semibold'
                : 'bg-white border-slate-200/70 text-slate-500'
            }`}
          >
            {p.label}
          </div>
        ))}
      </div>
    </div>
  );
}

const USER_SCENARIOS = [
  {
    role: 'Dành cho giáo viên & giảng viên',
    icon: Users,
    badgeClass: 'bg-violet-100 text-violet-800',
    borderClass: 'border-violet-200/80 hover:border-violet-400',
    points: [
      'Tráo nhanh nhiều mã đề từ một bộ câu hỏi và in PDF có sẵn đáp án',
      'Xếp chỗ ngồi theo từng phòng, đánh dấu bàn hỏng và xuất danh sách dán phòng',
      'Xem nhanh câu nào nhiều người làm sai để sửa bài trên lớp',
    ],
    cta: 'Soạn và tráo đề ngay',
    tabId: 3,
  },
  {
    role: 'Dành cho học sinh & sinh viên',
    icon: GraduationCap,
    badgeClass: 'bg-teal-100 text-teal-800',
    borderClass: 'border-teal-200/80 hover:border-teal-400',
    points: [
      'Luyện đề với nhiều thứ tự câu hỏi khác nhau để không học vẹt theo vị trí',
      'Tự kiểm tra điểm số và nhận biết dạng bài còn yếu',
      'Dễ dàng nạp file đề hoặc bảng điểm mới cho từng môn học',
    ],
    cta: 'Mở ngân hàng câu hỏi',
    tabId: 2,
  },
];

const DISCRETE_PRACTICAL_NOTES = [
  {
    id: 'trao-de',
    title: 'Vì sao các mã đề không trùng thứ tự cũ?',
    everydayMeaning:
      'Khi đảo câu hỏi và đáp án, hệ thống ưu tiên đẩy câu hỏi sang vị trí khác so với bản gốc để đề thi đa dạng hơn.',
    formula: (
      <span className="font-mono text-xs sm:text-sm font-semibold text-violet-700">
        D<sub>n</sub> = (n − 1)(D<sub>n−1</sub> + D<sub>n−2</sub>)
      </span>
    ),
    tabId: 3,
    cta: 'Thử tráo mã đề',
  },
  {
    id: 'xep-cho',
    title: 'Vì sao ghế gần nhau được phân mã đề khác nhau?',
    everydayMeaning:
      'Phòng thi giống như một lưới bàn ghế. Hệ thống tính toán để các chỗ ngồi sát nhau hạn chế nhận cùng một mã đề.',
    formula: (
      <span className="font-mono text-xs sm:text-sm font-semibold text-teal-700">
        Mã đề tối thiểu gợi ý ≥ (r + 1)<sup>2</sup>
      </span>
    ),
    tabId: 4,
    cta: 'Thử xếp chỗ',
  },
  {
    id: 'phan-tich',
    title: 'Hệ thống đánh giá độ khó và kết quả thế nào?',
    everydayMeaning:
      'Dựa trên tỷ lệ làm đúng và mức độ phân hóa của từng câu hỏi, hệ thống ước lượng năng lực để giáo viên và người học dễ theo dõi.',
    formula: (
      <span className="font-mono text-xs sm:text-sm font-semibold text-sky-700">
        P(θ) = 1 / [1 + e<sup>−a(θ − b)</sup>] (2PL-IRT)
      </span>
    ),
    tabId: 6,
    cta: 'Xem phân tích điểm',
  },
];

export default function Tab1({
  onStart,
  onNavigateTab,
  onSelectDiscretePreset,
  baseQuestions = [],
  examData = {},
  allStudents = [],
  roomList = [],
  numCodes = 6,
  examTitle = 'Đề kiểm tra',
  subjectName = 'Môn học',
}) {
  const [playing, setPlaying] = useState(true);
  const [openDiscrete, setOpenDiscrete] = useState(true);
  const [selectedNoteId, setSelectedNoteId] = useState('trao-de');

  const qCount = Array.isArray(baseQuestions) ? baseQuestions.length : 0;
  const codeCount = Array.isArray(examData?.codes) ? examData.codes.length : numCodes;
  const studentCount = Array.isArray(allStudents) ? allStudents.length : 0;
  const roomCount = Array.isArray(roomList) ? roomList.length : 0;

  const note =
    DISCRETE_PRACTICAL_NOTES.find((item) => item.id === selectedNoteId) ||
    DISCRETE_PRACTICAL_NOTES[0];

  const goTab = (tabId) => {
    if (onNavigateTab) onNavigateTab(tabId);
    else onStart?.();
  };

  return (
    <div className="space-y-8 leading-relaxed">
      {/* HERO SÁNG ĐẸP, RÕ CÔNG DỤNG THỰC TẾ */}
      <section className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-violet-100 via-teal-50/90 to-sky-100 border border-violet-200/80 p-6 sm:p-10 shadow-xs">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-7 space-y-4">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full bg-white text-violet-700 border border-violet-200 text-xs font-semibold shadow-2xs">
                <Sparkles className="w-3.5 h-3.5 text-violet-600" />
                <span>Trợ lý soạn đề &amp; tổ chức kiểm tra</span>
              </span>

              <button
                type="button"
                onClick={() => setOpenDiscrete((v) => !v)}
                className={`px-3.5 py-1 rounded-full text-xs font-semibold border transition cursor-pointer ${
                  openDiscrete
                    ? 'bg-gradient-to-r from-teal-600 to-emerald-600 text-white border-teal-600 shadow-2xs'
                    : 'bg-white text-slate-700 border-slate-200 hover:border-teal-300'
                }`}
              >
                {openDiscrete ? 'Đang mở giải thích Toán rời rạc' : 'Giải thích Toán rời rạc'}
              </button>
            </div>

            <h2 className="text-2xl sm:text-4xl font-bold tracking-tight text-slate-900 leading-snug">
              Làm đề kiểm tra, xếp chỗ ngồi và xem kết quả{' '}
              <span className="bg-gradient-to-r from-violet-600 via-purple-600 to-teal-600 bg-clip-text text-transparent">
                gọn gàng trong một nơi.
              </span>
            </h2>

            <p className="text-sm sm:text-base text-slate-600 max-w-2xl">
              Dùng ngay dữ liệu mẫu để trải nghiệm hoặc tải đề, danh sách và bảng điểm mới cho lớp học của bạn bất cứ lúc nào.
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <button
                type="button"
                onClick={() => (onSelectDiscretePreset ? onSelectDiscretePreset() : goTab(3))}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-gradient-to-r from-violet-600 to-indigo-600 hover:from-violet-700 hover:to-indigo-700 text-white text-xs font-semibold shadow-sm transition cursor-pointer"
              >
                <Shuffle className="w-4 h-4" />
                <span>Bắt đầu tráo đề</span>
                <ArrowRight className="w-4 h-4" />
              </button>

              <button
                type="button"
                onClick={() => goTab(4)}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-full bg-white hover:bg-teal-50 text-teal-800 border border-teal-200 text-xs font-semibold shadow-2xs transition cursor-pointer"
              >
                <LayoutGrid className="w-4 h-4 text-teal-600" />
                <span>Xếp chỗ phòng thi</span>
              </button>
            </div>
          </div>

          {/* THẺ TRẠNG THÁI HIỆN TẠI */}
          <div className="lg:col-span-5 rounded-3xl overflow-hidden bg-white border border-white shadow-sm">
            <div className="bg-gradient-to-r from-violet-600 via-purple-600 to-teal-500 px-5 py-3.5 text-white flex items-center justify-between">
              <span className="text-xs font-semibold truncate">{subjectName}</span>
              <span className="px-2.5 py-0.5 rounded-full bg-white/20 text-[11px] font-medium">
                Đang hoạt động
              </span>
            </div>

            <div className="p-5 space-y-4">
              <div>
                <div className="text-[11px] text-slate-400 font-medium">Đề đang mở</div>
                <div className="text-sm font-bold text-slate-900 mt-0.5 truncate">{examTitle}</div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="p-3 rounded-2xl bg-violet-50/80 border border-violet-200/60">
                  <div className="text-[11px] text-violet-700 font-medium">Câu hỏi</div>
                  <div className="text-lg font-bold font-mono text-slate-900 mt-0.5">
                    {qCount} câu
                  </div>
                </div>
                <div className="p-3 rounded-2xl bg-teal-50/80 border border-teal-200/60">
                  <div className="text-[11px] text-teal-700 font-medium">Mã đề</div>
                  <div className="text-lg font-bold font-mono text-slate-900 mt-0.5">
                    {codeCount} mã
                  </div>
                </div>
              </div>

              <div className="flex items-center justify-between pt-2 border-t border-slate-100 text-xs text-slate-600">
                <span>
                  <b className="text-slate-900 font-semibold">{roomCount}</b> phòng thi •{' '}
                  <b className="text-slate-900 font-semibold">{studentCount}</b> học viên
                </span>
                <button
                  type="button"
                  onClick={() => goTab(6)}
                  className="text-violet-700 font-semibold hover:underline cursor-pointer inline-flex items-center gap-1"
                >
                  <LineChart className="w-3.5 h-3.5" />
                  <span>Xem điểm</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* MINH HỌA CHUYỂN ĐỘNG TRỰC QUAN */}
      <section className="rounded-3xl bg-gradient-to-b from-white to-slate-50/80 p-6 sm:p-7 border border-slate-200/80 shadow-2xs space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <span className="px-3 py-0.5 rounded-full bg-violet-100 text-violet-800 text-xs font-semibold">
              Minh họa trực tiếp
            </span>
            <h3 className="text-base sm:text-lg font-bold text-slate-900 mt-1.5">
              Ba việc phổ biến nhất khi tổ chức kiểm tra
            </h3>
          </div>

          <button
            type="button"
            onClick={() => setPlaying((p) => !p)}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-white hover:bg-slate-100 text-slate-700 border border-slate-200 text-xs font-medium cursor-pointer transition shadow-2xs"
          >
            {playing ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
            <span>{playing ? 'Tạm dừng minh họa' : 'Chạy minh họa'}</span>
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {playing ? (
            <>
              <PracticalShuffleDemo />
              <PracticalSeatingDemo />
              <PracticalInsightDemo />
            </>
          ) : (
            <>
              <div className="p-5 rounded-2xl bg-white border border-slate-200 text-xs text-slate-600">
                Đảo thứ tự câu hỏi và đáp án để tạo nhiều mã đề khác nhau.
              </div>
              <div className="p-5 rounded-2xl bg-white border border-slate-200 text-xs text-slate-600">
                Xếp chỗ ngồi theo hàng cột và hạn chế trùng mã đề kề nhau.
              </div>
              <div className="p-5 rounded-2xl bg-white border border-slate-200 text-xs text-slate-600">
                Xem mức độ nắm bài và câu hỏi cần ôn lại sau kiểm tra.
              </div>
            </>
          )}
        </div>
      </section>

      {/* HAI NHÓM NGƯỜI DÙNG THỰC TẾ */}
      <section className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {USER_SCENARIOS.map((item) => {
          const IconComp = item.icon;
          return (
            <div
              key={item.role}
              className={`rounded-3xl bg-white p-6 border ${item.borderClass} shadow-2xs transition flex flex-col justify-between gap-5`}
            >
              <div className="space-y-4">
                <div className="flex items-center gap-3">
                  <div className={`w-10 h-10 rounded-2xl ${item.badgeClass} flex items-center justify-center`}>
                    <IconComp className="w-5 h-5" />
                  </div>
                  <h3 className="text-base font-bold text-slate-900">{item.role}</h3>
                </div>

                <ul className="space-y-2.5 text-xs sm:text-sm text-slate-600">
                  {item.points.map((pt) => (
                    <li key={pt} className="flex items-start gap-2">
                      <CheckCircle2 className="w-4 h-4 text-teal-600 shrink-0 mt-0.5" />
                      <span>{pt}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <button
                type="button"
                onClick={() => goTab(item.tabId)}
                className="self-start inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-slate-900 hover:bg-violet-700 text-white text-xs font-semibold transition cursor-pointer"
              >
                <span>{item.cta}</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          );
        })}
      </section>

      {/* GIẢI THÍCH TOÁN RỜI RẠC GẮN VỚI CÁCH DÙNG HẰNG NGÀY */}
      {openDiscrete && (
        <section className="rounded-3xl overflow-hidden bg-white border border-violet-200/80 shadow-xs">
          <div className="bg-gradient-to-r from-violet-600 via-purple-600 to-teal-600 text-white px-6 py-5 flex flex-wrap items-center justify-between gap-3">
            <div>
              <span className="px-2.5 py-0.5 rounded-full bg-white/20 text-[11px] font-semibold">
                Toán rời rạc trong thực tế
              </span>
              <h3 className="text-base sm:text-lg font-bold mt-1">
                Nguyên lý đằng sau việc tráo đề, xếp chỗ và đánh giá điểm
              </h3>
            </div>
            <div className="text-xs bg-white/15 px-3.5 py-2 rounded-2xl">
              Số cách đảo ước tính:{' '}
              <b className="font-mono">
                {qCount > 0 && qCount <= 10
                  ? `${Number(countDerangements(qCount) ?? 0).toLocaleString('vi-VN')} cách`
                  : 'Rất nhiều'}
              </b>
            </div>
          </div>

          <div className="p-6 space-y-5">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              {DISCRETE_PRACTICAL_NOTES.map((n) => {
                const active = n.id === note.id;
                return (
                  <button
                    key={n.id}
                    type="button"
                    onClick={() => setSelectedNoteId(n.id)}
                    className={`p-4 rounded-2xl border text-left transition cursor-pointer ${
                      active
                        ? 'bg-violet-50/90 border-violet-500 text-slate-900 shadow-2xs'
                        : 'bg-slate-50/70 hover:bg-white border-slate-200/80 text-slate-700'
                    }`}
                  >
                    <div className="text-xs font-bold text-slate-900">{n.title}</div>
                  </button>
                );
              })}
            </div>

            <div className="rounded-2xl bg-slate-50/80 border border-slate-200/80 p-5 grid grid-cols-1 lg:grid-cols-12 gap-5 items-center">
              <div className="lg:col-span-8 space-y-2">
                <h4 className="text-base font-bold text-slate-900">{note.title}</h4>
                <p className="text-xs sm:text-sm text-slate-700">{note.everydayMeaning}</p>
              </div>

              <div className="lg:col-span-4 bg-white rounded-2xl p-4 border border-slate-200/80 space-y-3">
                <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-200/70 text-center">
                  {note.formula}
                </div>
                <button
                  type="button"
                  onClick={() => goTab(note.tabId)}
                  className="w-full inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-full bg-violet-600 hover:bg-violet-700 text-white text-xs font-semibold cursor-pointer transition"
                >
                  <FileText className="w-3.5 h-3.5" />
                  <span>{note.cta}</span>
                </button>
              </div>
            </div>
          </div>
        </section>
      )}
    </div>
  );
}