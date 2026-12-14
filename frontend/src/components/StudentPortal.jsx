// src/components/StudentPortal.jsx
import React, { useState, useEffect, useMemo } from 'react';
import {
  Search,
  MapPin,
  Clock,
  CheckCircle2,
  Award,
  Printer,
  PlayCircle,
  RotateCcw,
  IdCard,
  BookOpenCheck,
} from 'lucide-react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid,
} from 'recharts';
import MathText from './MathText';
import QrBadge from './QrBadge';
import { printStudentReportPDF } from '../utils/examExporter';

export default function StudentPortal({
  allStudents = [],
  seatingData = {},
  examData = {},
  baseQuestions = [],
  rows = 4,
  cols = 6,
  broken = new Set(),
  roomName = 'Phòng 101 - Giảng đường B1',
  subjectName = 'Toán rời rạc',
}) {
  const roster = useMemo(() => {
    if (Array.isArray(seatingData?.roster) && seatingData.roster.length > 0) {
      return seatingData.roster;
    }
    return (allStudents || []).slice(0, 40).map((s, idx) => ({
      stt: idx + 1,
      studentId: s.studentId || `SV${String(idx + 1).padStart(3, '0')}`,
      fullName: s.fullName || `Sinh viên ${idx + 1}`,
      r: Math.floor(idx / Math.max(1, cols)),
      c: idx % Math.max(1, cols),
      seatKey: `${Math.floor(idx / Math.max(1, cols))}-${idx % Math.max(1, cols)}`,
      seatLabel: `Hàng ${Math.floor(idx / Math.max(1, cols)) + 1} - Ghế ${(idx % Math.max(1, cols)) + 1}`,
      codeNum: (idx % 4) + 1,
      codeName: `Mã ${101 + (idx % 4)}`,
    }));
  }, [seatingData, allStudents, cols]);

  const [selectedId, setSelectedId] = useState(() => roster[0]?.studentId || 'SV001');
  const [searchInput, setSearchInput] = useState('');
  const [subView, setSubView] = useState('card'); // card | mock | profile
  const [answers, setAnswers] = useState({});
  const [submitted, setSubmitted] = useState(false);
  const [timeLeft, setTimeLeft] = useState(15 * 60);

  useEffect(() => {
    if (roster.length > 0 && !roster.some((s) => s.studentId === selectedId)) {
      setSelectedId(roster[0].studentId);
    }
  }, [roster, selectedId]);

  const student = useMemo(
    () => roster.find((s) => s.studentId === selectedId) || roster[0] || {
      studentId: 'SV001',
      fullName: 'Sinh viên Mẫu',
      r: 0,
      c: 0,
      seatKey: '0-0',
      seatLabel: 'Hàng 1 - Ghế 1',
      codeNum: 1,
      codeName: 'Mã 101',
    },
    [roster, selectedId]
  );

  const assignedCodeObj = useMemo(() => {
    const codes = Array.isArray(examData?.codes) ? examData.codes : [];
    if (codes.length === 0) return null;
    return codes[(Math.max(1, student.codeNum || 1) - 1) % codes.length] || codes[0];
  }, [examData, student]);

  const mockQuestions = useMemo(() => {
    const topicById = new Map((baseQuestions || []).map((q) => [q.id, q.topic || 'Chuyên đề chung']));
    if (assignedCodeObj?.items?.length) {
      const abcdOnly = assignedCodeObj.items.filter((it) => (it.mode || 'abcd') === 'abcd');
      const pool = abcdOnly.length >= 4 ? abcdOnly : assignedCodeObj.items;
      return pool.slice(0, 10).map((it, idx) => ({
        id: it.id || `Q${idx + 1}`,
        topic: topicById.get(it.id) || 'Toán rời rạc',
        content: it.content,
        options:
          Array.isArray(it.shuffledOptions) && it.shuffledOptions.length >= 2
            ? it.shuffledOptions
            : ['Phương án A', 'Phương án B', 'Phương án C', 'Phương án D'],
        correctLetter: String(it.correctAnswer || 'A').charAt(0).toUpperCase(),
        explanation: `Đáp án đúng là ${String(it.correctAnswer || 'A').charAt(0).toUpperCase()} — dựa trên bộ khóa đáp án của ${assignedCodeObj.codeId}.`,
      }));
    }
    return [
      {
        id: 'Q1',
        topic: 'Logic & Tập hợp',
        content: 'Cho tập $A = \\{1, 2, 3\\}$. Số tập con của $A$ là bao nhiêu?',
        options: ['6', '8', '9', '3'],
        correctLetter: 'B',
        explanation: 'Một tập hợp có $n$ phần tử luôn có $2^n = 2^3 = 8$ tập con.',
      },
      {
        id: 'Q2',
        topic: 'Lý thuyết Đồ thị',
        content: 'Một cây có $10$ đỉnh luôn có đúng bao nhiêu cạnh?',
        options: ['8', '9', '10', '11'],
        correctLetter: 'B',
        explanation: 'Mọi cây có $n$ đỉnh đều có đúng $n - 1 = 9$ cạnh.',
      },
    ];
  }, [assignedCodeObj, baseQuestions]);

  useEffect(() => {
    if (subView !== 'mock' || submitted) return;
    const timer = setInterval(() => {
      setTimeLeft((t) => (t > 0 ? t - 1 : 0));
    }, 1000);
    return () => clearInterval(timer);
  }, [subView, submitted]);

  const scoreInfo = useMemo(() => {
    let correct = 0;
    const topicMap = {};
    const letters = ['A', 'B', 'C', 'D'];
    mockQuestions.forEach((q, idx) => {
      const tp = q.topic || 'Chuyên đề chung';
      if (!topicMap[tp]) topicMap[tp] = { topic: tp, total: 0, right: 0 };
      topicMap[tp].total += 1;
      const chosenLetter = answers[idx] !== undefined ? letters[answers[idx]] : null;
      if (chosenLetter && chosenLetter === q.correctLetter) {
        correct += 1;
        topicMap[tp].right += 1;
      }
    });
    const total = mockQuestions.length || 1;
    const ratio = correct / total;
    const score10 = Number((ratio * 10).toFixed(2));
    const masteryIndex = Number(((ratio - 0.5) * 4).toFixed(2));
    const level =
      score10 >= 8.5
        ? 'Rất vững kiến thức'
        : score10 >= 7.0
        ? 'Nắm khá tốt'
        : score10 >= 5.0
        ? 'Đạt yêu cầu cơ bản'
        : 'Cần ôn tập bổ sung';

    const topicChart = Object.values(topicMap).map((t) => ({
      topic: t.topic,
      pct: Math.round((t.right / Math.max(1, t.total)) * 100),
      right: t.right,
      total: t.total,
    }));

    return { correct, total, score10, masteryIndex, level, topicChart };
  }, [answers, mockQuestions]);

  const handleQuickLookup = (e) => {
    e.preventDefault();
    const q = searchInput.trim().toLowerCase();
    if (!q) return;
    const found = roster.find(
      (s) =>
        s.studentId.toLowerCase().includes(q) ||
        s.fullName.toLowerCase().includes(q)
    );
    if (found) {
      setSelectedId(found.studentId);
      setSubmitted(false);
      setAnswers({});
      setTimeLeft(15 * 60);
    }
  };

  const brokenSet = broken instanceof Set ? broken : new Set(broken || []);
  const formatTime = (s) =>
    `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;

  return (
    <div className="space-y-5 leading-relaxed">
      {/* Thanh tra cứu & chuyển chức năng con */}
      <div className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-2xs flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-2.5">
          <form onSubmit={handleQuickLookup} className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
            <input
              type="text"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Nhập SBD hoặc tên..."
              className="pl-9 pr-3 py-1.5 rounded-full bg-slate-50 border border-slate-200 text-xs text-slate-800 focus:bg-white focus:border-violet-500 focus:outline-none w-44"
            />
          </form>

          <select
            value={student.studentId}
            onChange={(e) => {
              setSelectedId(e.target.value);
              setSubmitted(false);
              setAnswers({});
              setTimeLeft(15 * 60);
            }}
            className="px-3.5 py-1.5 rounded-full bg-slate-50 border border-slate-200 text-xs font-medium text-slate-800"
          >
            {roster.map((s) => (
              <option key={s.studentId} value={s.studentId}>
                {s.studentId} — {s.fullName} ({s.codeName})
              </option>
            ))}
          </select>
        </div>

        <div className="flex flex-wrap items-center gap-1.5 bg-slate-100 p-1 rounded-full">
          {[
            { id: 'card', label: 'Thẻ dự thi & Vị trí ghế', icon: IdCard },
            { id: 'mock', label: 'Phòng thi thử trực tuyến', icon: PlayCircle },
            { id: 'profile', label: 'Hồ sơ năng lực & Phiếu điểm', icon: Award },
          ].map((t) => {
            const Icon = t.icon;
            const active = subView === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setSubView(t.id)}
                className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-medium transition cursor-pointer ${
                  active
                    ? 'bg-violet-600 text-white shadow-2xs font-semibold'
                    : 'text-slate-600 hover:bg-white hover:text-slate-900'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{t.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* 1. THẺ DỰ THI & ĐỊNH VỊ GHẾ NGỒI */}
      {subView === 'card' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <div className="lg:col-span-5 bg-white rounded-2xl p-6 border border-slate-200/80 shadow-2xs space-y-4">
            <div className="flex items-start justify-between gap-3 border-b border-slate-100 pb-4">
              <div>
                <span className="px-2.5 py-0.5 rounded-full bg-violet-50 text-violet-700 border border-violet-200 text-[11px] font-semibold">
                  Thẻ dự thi điện tử
                </span>
                <h3 className="text-lg font-bold text-slate-900 mt-1.5">{student.fullName}</h3>
                <p className="text-xs text-slate-500">Học phần: {subjectName}</p>
              </div>
              <QrBadge
                value={`VJU | SBD: ${student.studentId} | ${student.codeName} | ${student.seatLabel}`}
                size={76}
                label={student.codeName}
              />
            </div>

            <div className="grid grid-cols-2 gap-3 text-xs">
              <div className="p-3 rounded-xl bg-slate-50 border border-slate-200/70">
                <div className="text-slate-500">Số báo danh</div>
                <div className="font-mono font-bold text-slate-900 text-sm mt-0.5">
                  {student.studentId}
                </div>
              </div>
              <div className="p-3 rounded-xl bg-violet-50/70 border border-violet-200/70">
                <div className="text-violet-700">Mã đề được cấp</div>
                <div className="font-mono font-bold text-violet-900 text-sm mt-0.5">
                  {student.codeName}
                </div>
              </div>
              <div className="p-3 rounded-xl bg-slate-50 border border-slate-200/70">
                <div className="text-slate-500">Phòng thi</div>
                <div className="font-semibold text-slate-900 mt-0.5">{roomName}</div>
              </div>
              <div className="p-3 rounded-xl bg-teal-50/70 border border-teal-200/70">
                <div className="text-teal-700">Vị trí ghế ngồi</div>
                <div className="font-semibold text-teal-900 mt-0.5">{student.seatLabel}</div>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setSubView('mock')}
              className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-full bg-violet-600 hover:bg-violet-700 text-white text-xs font-semibold transition cursor-pointer"
            >
              <BookOpenCheck className="w-4 h-4" />
              <span>Vào phòng thi thử với {student.codeName}</span>
            </button>
          </div>

          <div className="lg:col-span-7 bg-white rounded-2xl p-6 border border-slate-200/80 shadow-2xs space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h4 className="font-bold text-sm text-slate-900 flex items-center gap-1.5">
                  <MapPin className="w-4 h-4 text-violet-600" />
                  <span>Sơ đồ định vị chỗ ngồi của bạn ({roomName})</span>
                </h4>
                <p className="text-xs text-slate-500">
                  Ô màu tím đậm là vị trí ngồi của thí sinh {student.studentId}.
                </p>
              </div>
              <span className="px-3 py-1 rounded-full bg-slate-900 text-white text-[11px] font-semibold">
                Bảng &amp; Bàn giám thị ở phía trên
              </span>
            </div>

            <div className="overflow-x-auto py-1">
              <div
                className="grid gap-2 mx-auto w-fit"
                style={{ gridTemplateColumns: `repeat(${cols}, minmax(74px, 1fr))` }}
              >
                {Array.from({ length: rows }).map((_, r) =>
                  Array.from({ length: cols }).map((__, c) => {
                    const key = `${r}-${c}`;
                    const isBroken = brokenSet.has(key);
                    const isMe = r === student.r && c === student.c;
                    if (isBroken) {
                      return (
                        <div
                          key={key}
                          className="h-14 rounded-xl border border-dashed border-slate-300 bg-slate-50 text-slate-400 flex flex-col items-center justify-center text-[10px]"
                        >
                          <span>Trống</span>
                        </div>
                      );
                    }
                    return (
                      <div
                        key={key}
                        className={`h-14 px-1.5 rounded-xl border flex flex-col items-center justify-center text-center transition ${
                          isMe
                            ? 'bg-violet-600 border-violet-700 text-white shadow-md scale-105 ring-2 ring-violet-300'
                            : 'bg-slate-50 border-slate-200 text-slate-600'
                        }`}
                      >
                        <span className="text-[10px] font-mono font-semibold">
                          H{r + 1}-G{c + 1}
                        </span>
                        <span className="text-[10px] truncate max-w-full">
                          {isMe ? 'Vị trí của bạn' : `Mã ${100 + (seatingData?.colors?.[key] || 1)}`}
                        </span>
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 2. PHÒNG THI THỬ TRỰC TUYẾN */}
      {subView === 'mock' && (
        <div className="bg-white rounded-2xl p-6 border border-slate-200/80 shadow-2xs space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
            <div>
              <span className="px-2.5 py-0.5 rounded-full bg-teal-50 text-teal-700 border border-teal-200 text-[11px] font-semibold">
                {student.codeName} • {subjectName}
              </span>
              <h3 className="text-base font-bold text-slate-900 mt-1">
                Phòng thi thử trực tuyến ({mockQuestions.length} câu hỏi)
              </h3>
            </div>

            <div className="flex items-center gap-3">
              <div
                className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full font-mono text-xs font-bold border ${
                  timeLeft < 180
                    ? 'bg-rose-50 text-rose-700 border-rose-200'
                    : 'bg-slate-50 text-slate-800 border-slate-200'
                }`}
              >
                <Clock className="w-3.5 h-3.5" />
                <span>{formatTime(timeLeft)}</span>
              </div>

              {submitted && (
                <button
                  type="button"
                  onClick={() => {
                    setSubmitted(false);
                    setAnswers({});
                    setTimeLeft(15 * 60);
                  }}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-medium cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Làm lại</span>
                </button>
              )}
            </div>
          </div>

          <div className="space-y-4">
            {mockQuestions.map((q, idx) => {
              const letters = ['A', 'B', 'C', 'D'];
              return (
                <div
                  key={`${q.id}-${idx}`}
                  className="p-4 rounded-xl border border-slate-200/80 bg-slate-50/40 space-y-3"
                >
                  <div className="flex items-start justify-between gap-2 text-xs sm:text-sm font-semibold text-slate-900">
                    <div>
                      <span className="text-violet-700 mr-1.5">Câu {idx + 1}:</span>
                      <MathText text={q.content} />
                    </div>
                    <span className="shrink-0 px-2 py-0.5 rounded-full bg-white border border-slate-200 text-[10px] font-medium text-slate-500">
                      {q.topic}
                    </span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {q.options.slice(0, 4).map((opt, oIdx) => {
                      const letter = letters[oIdx];
                      const chosen = answers[idx] === oIdx;
                      const isRight = submitted && letter === q.correctLetter;
                      const isWrongChosen = submitted && chosen && letter !== q.correctLetter;

                      return (
                        <button
                          key={oIdx}
                          type="button"
                          disabled={submitted}
                          onClick={() => setAnswers((prev) => ({ ...prev, [idx]: oIdx }))}
                          className={`text-left px-3.5 py-2.5 rounded-xl border text-xs transition ${
                            isRight
                              ? 'bg-emerald-50 border-emerald-500 text-emerald-950 font-semibold'
                              : isWrongChosen
                              ? 'bg-rose-50 border-rose-400 text-rose-900'
                              : chosen
                              ? 'bg-violet-50 border-violet-500 text-violet-950 font-semibold'
                              : 'bg-white border-slate-200 text-slate-700 hover:border-violet-300'
                          } ${submitted ? 'cursor-default' : 'cursor-pointer'}`}
                        >
                          <strong className="mr-1.5">{letter}.</strong>
                          <MathText text={opt} />
                        </button>
                      );
                    })}
                  </div>

                  {submitted && (
                    <div className="text-xs text-teal-800 bg-teal-50/80 border border-teal-200/70 px-3 py-2 rounded-lg">
                      <strong>Giải thích:</strong> <MathText text={q.explanation} />
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-slate-100">
            <span className="text-xs text-slate-500">
              Đã chọn {Object.keys(answers).length}/{mockQuestions.length} câu hỏi
            </span>

            {!submitted ? (
              <button
                type="button"
                onClick={() => setSubmitted(true)}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-violet-600 hover:bg-violet-700 text-white text-xs font-semibold cursor-pointer"
              >
                <CheckCircle2 className="w-4 h-4" />
                <span>Nộp bài &amp; Chấm điểm tức thì</span>
              </button>
            ) : (
              <div className="flex items-center gap-3">
                <span className="text-sm font-bold text-violet-700">
                  Kết quả: {scoreInfo.score10}/10 ({scoreInfo.correct}/{scoreInfo.total} câu đúng)
                </span>
                <button
                  type="button"
                  onClick={() => setSubView('profile')}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-teal-600 hover:bg-teal-700 text-white text-xs font-semibold cursor-pointer"
                >
                  <Award className="w-4 h-4" />
                  <span>Xem hồ sơ năng lực</span>
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* 3. HỒ SƠ NĂNG LỰC CÁ NHÂN & XUẤT PHIẾU BÁO ĐIỂM */}
      {subView === 'profile' && (
        <div className="bg-white rounded-2xl p-6 border border-slate-200/80 shadow-2xs space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-100 pb-4">
            <div>
              <span className="px-2.5 py-0.5 rounded-full bg-violet-50 text-violet-700 border border-violet-200 text-[11px] font-semibold">
                Hồ sơ kết quả cá nhân
              </span>
              <h3 className="text-base font-bold text-slate-900 mt-1">
                {student.fullName} ({student.studentId}) — {student.codeName}
              </h3>
            </div>

            <button
              type="button"
              onClick={() =>
                printStudentReportPDF({
                  student,
                  scoreInfo,
                  subjectName,
                  roomName,
                })
              }
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-full bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold cursor-pointer"
            >
              <Printer className="w-4 h-4" />
              <span>Xuất phiếu báo điểm cá nhân (PDF)</span>
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
            <div className="p-4 rounded-xl bg-violet-50/70 border border-violet-200/70">
              <div className="text-violet-700 font-medium">Điểm số đạt được</div>
              <div className="text-2xl font-extrabold font-mono text-slate-900 mt-1">
                {scoreInfo.score10} / 10
              </div>
              <div className="text-slate-600 mt-0.5">
                Đúng {scoreInfo.correct}/{scoreInfo.total} câu hỏi
              </div>
            </div>

            <div className="p-4 rounded-xl bg-teal-50/70 border border-teal-200/70">
              <div className="text-teal-700 font-medium">Đánh giá mức độ nắm vững</div>
              <div className="text-lg font-bold text-slate-900 mt-1">{scoreInfo.level}</div>
              <div className="text-slate-600 mt-0.5">
                Chỉ số ước lượng năng lực: {scoreInfo.masteryIndex >= 0 ? `+${scoreInfo.masteryIndex}` : scoreInfo.masteryIndex}
              </div>
            </div>

            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200/70 flex items-center justify-between">
              <div>
                <div className="text-slate-500 font-medium">Xác thực phiếu điểm</div>
                <div className="text-sm font-bold text-slate-900 mt-1">{roomName}</div>
                <div className="text-slate-500 mt-0.5">{student.seatLabel}</div>
              </div>
              <QrBadge value={`VJU | SBD: ${student.studentId} | Diem: ${scoreInfo.score10}/10`} size={58} />
            </div>
          </div>

          <div>
            <h4 className="font-bold text-sm text-slate-900 mb-3">
              Mức độ thành thạo theo từng chuyên đề (%)
            </h4>
            <div className="h-56">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={scoreInfo.topicChart}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#F1F5F9" />
                  <XAxis dataKey="topic" tick={{ fontSize: 11 }} />
                  <YAxis domain={[0, 100]} unit="%" tick={{ fontSize: 11 }} />
                  <Tooltip formatter={(val, _, item) => [`${val}% (${item.payload.right}/${item.payload.total} câu)`, 'Tỷ lệ đúng']} />
                  <Bar dataKey="pct" name="Mức thành thạo" fill="#7C3AED" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
