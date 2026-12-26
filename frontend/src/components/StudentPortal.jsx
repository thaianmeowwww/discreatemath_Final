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
import { buildStudentMockQuestions, countAnsweredMockUnits, normalizeShortAnswer, scoreStudentMock } from '../core/studentAssessment';

export default function StudentPortal({
  isDemo = true,
  seatingData = {},
  examData = {},
  baseQuestions = [],
  durationMinutes = 15,
  rows = 4,
  cols = 6,
  broken = new Set(),
  roomName = 'Phòng 101 - Giảng đường B1',
  subjectName = 'Toán rời rạc',
}) {
  const roster = seatingData.roster;
  const examDurationSeconds = Math.max(60, (Number(durationMinutes) || 15) * 60);
  const [selectedId, setSelectedId] = useState(() => roster[0].studentId);
  const [searchInput, setSearchInput] = useState('');
  const [subView, setSubView] = useState('card'); // card | mock | profile
  const [answers, setAnswers] = useState({});
  const [submitted, setSubmitted] = useState(false);
  const [timeLeft, setTimeLeft] = useState(examDurationSeconds);

  const student = roster.find(s => s.studentId === selectedId) || roster[0];

  const assignedCodeObj = useMemo(() => {
    const codes = Array.isArray(examData?.codes) ? examData.codes : [];
    if (codes.length === 0) return null;
    return codes[student.codeNum - 1];
  }, [examData, student]);

  const mockQuestions = useMemo(() => buildStudentMockQuestions({
    isDemo, assignedCode: assignedCodeObj, baseQuestions,
  }), [isDemo, assignedCodeObj, baseQuestions]);

  useEffect(() => {
    if (subView !== 'mock' || submitted) return;
    const timer = setInterval(() => {
      setTimeLeft((t) => (t > 0 ? t - 1 : 0));
    }, 1000);
    return () => clearInterval(timer);
  }, [subView, submitted]);

  const scoreInfo = useMemo(() => scoreStudentMock(mockQuestions, answers), [answers, mockQuestions]);
  const answeredUnits = countAnsweredMockUnits(mockQuestions, answers);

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
      setTimeLeft(examDurationSeconds);
    }
  };

  const brokenSet = broken instanceof Set ? broken : new Set(broken || []);
  const formatTime = (s) =>
    `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;

  return (
    <div className="space-y-5 leading-relaxed">
      {/* Thanh tra cứu & chuyển chức năng con */}
      <div className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-2xs flex flex-wrap items-center justify-between gap-4">
        <div className="flex w-full min-w-0 flex-wrap items-center gap-2.5 lg:w-auto">
          <form onSubmit={handleQuickLookup} className="relative w-full sm:w-auto">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
            <input
              type="text"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              aria-label="Tìm theo số báo danh hoặc tên"
              placeholder="Nhập SBD hoặc tên..."
              className="pl-9 pr-3 py-1.5 rounded-full bg-slate-50 border border-slate-200 text-base sm:text-sm text-slate-800 focus:bg-white focus:border-violet-500 focus:outline-none min-h-11 w-full sm:w-52"
            />
          </form>

          <div className="w-full min-w-0 overflow-hidden rounded-xl focus-within:ring-2 focus-within:ring-violet-500 sm:w-80 sm:max-w-full">
            <select
              aria-label="Chọn sinh viên"
              value={student.studentId}
              onChange={(e) => {
                setSelectedId(e.target.value);
                setSubmitted(false);
                setAnswers({});
                setTimeLeft(15 * 60);
              }}
              className="block w-full min-w-0 min-h-11 px-3.5 py-1.5 rounded-xl bg-slate-50 border border-slate-200 text-base sm:text-sm font-medium text-slate-800"
            >
              {roster.map((s) => (
                <option key={s.studentId} value={s.studentId}>
                  {s.studentId} — {s.fullName} ({s.codeName})
                </option>
              ))}
            </select>
          </div>
        </div>

        {isDemo && <div className="flex w-full min-w-0 flex-wrap items-center gap-1.5 bg-slate-100 p-1 rounded-xl sm:w-auto">
          {[
            { id: 'card', label: 'Thẻ dự thi', icon: IdCard },
            { id: 'mock', label: 'Thi thử trực tuyến', icon: PlayCircle },
            { id: 'profile', label: 'Hồ sơ năng lực', icon: Award },
          ].map((t) => {
            const Icon = t.icon;
            const active = subView === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setSubView(t.id)}
                className={`inline-flex min-h-11 items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-medium transition cursor-pointer ${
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
        </div>}
      </div>

      {/* 1. THẺ DỰ THI & ĐỊNH VỊ GHẾ NGỒI */}
      {subView === 'card' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <div className="lg:col-span-5 min-w-0 bg-white rounded-2xl p-4 sm:p-6 border border-slate-200/80 shadow-2xs space-y-4">
            <div className="flex items-start justify-between gap-3 border-b border-slate-100 pb-4">
              <div>
                <span className="px-2.5 py-0.5 rounded-full bg-violet-50 text-violet-700 border border-violet-200 text-[11px] font-semibold">
                  Thẻ dự thi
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
                <div className="text-violet-700">Mã đề</div>
                <div className="font-mono font-bold text-violet-900 text-sm mt-0.5">
                  {student.codeName}
                </div>
              </div>
              <div className="p-3 rounded-xl bg-slate-50 border border-slate-200/70">
                <div className="text-slate-500">Phòng thi</div>
                <div className="font-semibold text-slate-900 mt-0.5">{roomName}</div>
              </div>
              <div className="p-3 rounded-xl bg-teal-50/70 border border-teal-200/70">
                <div className="text-teal-700">Vị trí ngồi</div>
                <div className="font-semibold text-teal-900 mt-0.5">{student.seatLabel}</div>
              </div>
            </div>

            {isDemo && <button
              type="button"
              onClick={() => setSubView('mock')}
              className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-full bg-violet-600 hover:bg-violet-700 text-white text-xs font-semibold transition cursor-pointer"
            >
              <BookOpenCheck className="w-4 h-4" />
              <span>Vào phòng thi với {student.codeName}</span>
            </button>}
          </div>

          <div className="lg:col-span-7 min-w-0 bg-white rounded-2xl p-4 sm:p-6 border border-slate-200/80 shadow-2xs space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h4 className="font-bold text-sm text-slate-900 flex items-center gap-1.5">
                  <MapPin className="w-4 h-4 text-violet-600" />
                  <span>Sơ đồ định vị chỗ ngồi({roomName})</span>
                </h4>
                <p className="text-xs text-slate-500">
                  Ô màu tím đậm là vị trí ngồi của thí sinh {student.studentId}.
                </p>
              </div>
              <span className="px-3 py-1 rounded-full bg-slate-900 text-white text-[11px] font-semibold">
                Bảng 
              </span>
            </div>

            <div className="overflow-x-auto py-1" role="region" tabIndex={0} aria-label="Sơ đồ ghế dự thi, có thể cuộn ngang">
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
                Thi thử trực tuyến ({mockQuestions.length} câu hỏi)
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
                    setTimeLeft(examDurationSeconds);
                  }}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-medium cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Làm lại</span>
                </button>
              )}
            </div>
          </div>

          <p className="-mt-2 text-xs text-slate-500">Bản thi thử dùng điểm mô phỏng, chia đều trên từng câu trắc nghiệm, từng ý đúng/sai và từng câu trả lời ngắn. Kết quả không thay thế thang điểm chính thức.</p>
          <div className="space-y-4">
            {mockQuestions.map((q, idx) => {
              const letters = ['A', 'B', 'C', 'D'];
              const chosen = answers[idx];
              return (
                <div key={`${q.id}-${idx}`} className="p-4 rounded-xl border border-slate-200/80 bg-slate-50/40 space-y-3">
                  <div className="flex items-start justify-between gap-2 text-xs sm:text-sm font-semibold text-slate-900">
                    <div>
                      <span className="text-violet-700 mr-1.5">Câu {idx + 1}:</span>
                      <MathText text={q.content} />
                    </div>
                    <span className="shrink-0 px-2 py-0.5 rounded-full bg-white border border-slate-200 text-[10px] font-medium text-slate-500">{q.topic}</span>
                  </div>

                  {q.mode === 'abcd' && <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {q.options.slice(0, 4).map((opt, oIdx) => {
                      const letter = letters[oIdx];
                      const selected = chosen === oIdx;
                      const correct = submitted && letter === q.correctLetter;
                      const wrong = submitted && selected && letter !== q.correctLetter;
                      return <button key={oIdx} type="button" disabled={submitted}
                        onClick={() => setAnswers((prev) => ({ ...prev, [idx]: oIdx }))}
                        className={`text-left px-3.5 py-2.5 rounded-xl border text-xs transition ${
                          correct ? 'bg-emerald-50 border-emerald-500 text-emerald-950 font-semibold'
                            : wrong ? 'bg-rose-50 border-rose-400 text-rose-900'
                              : selected ? 'bg-violet-50 border-violet-500 text-violet-950 font-semibold'
                                : 'bg-white border-slate-200 text-slate-700 hover:border-violet-300'
                        } ${submitted ? 'cursor-default' : 'cursor-pointer'}`}>
                        <strong className="mr-1.5">{letter}.</strong><MathText text={opt} />
                      </button>;
                    })}
                  </div>}

                  {q.mode === 'tf4' && <div className="space-y-2">
                    {q.statements.map((statement, subIdx) => {
                      const selected = chosen?.[subIdx];
                      const answer = q.correctSubAnswers[subIdx];
                      const correct = submitted && selected === answer;
                      const wrong = submitted && selected !== undefined && selected !== answer;
                      return <div key={`${q.id}-y${subIdx}`} className={`grid gap-2 rounded-xl border p-3 sm:grid-cols-[1fr_auto] ${
                        correct ? 'border-emerald-300 bg-emerald-50/70' : wrong ? 'border-rose-300 bg-rose-50/70' : 'border-slate-200 bg-white'
                      }`}>
                        <p className="text-xs text-slate-800"><b className="mr-1">{['a)', 'b)', 'c)', 'd)'][subIdx]}</b><MathText text={statement} /></p>
                        <div className="flex gap-2">
                          {['Đúng', 'Sai'].map((value) => <button key={value} type="button" disabled={submitted}
                            aria-pressed={selected === value}
                            onClick={() => setAnswers((prev) => ({ ...prev, [idx]: { ...(prev[idx] || {}), [subIdx]: value } }))}
                            className={`min-h-9 rounded-lg border px-3 text-xs font-semibold ${
                              selected === value ? 'border-violet-500 bg-violet-100 text-violet-900' : 'border-slate-200 bg-white text-slate-700'
                            }`}>{value}</button>)}
                        </div>
                        {submitted && <p className="text-[11px] font-medium text-slate-600 sm:col-span-2">Đáp án đúng: {answer}</p>}
                      </div>;
                    })}
                  </div>}

                  {q.mode === 'short' && <div className="space-y-2">
                    <label className="block text-xs font-medium text-slate-700" htmlFor={`short-${q.id}-${idx}`}>Câu trả lời</label>
                    <input id={`short-${q.id}-${idx}`} type="text" value={chosen ?? ''} disabled={submitted}
                      onChange={(event) => setAnswers((prev) => ({ ...prev, [idx]: event.target.value }))}
                      placeholder="Nhập đáp án ngắn" className="min-h-11 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm sm:max-w-sm" />
                    {submitted && <p className={`text-xs font-medium ${normalizeShortAnswer(chosen) === normalizeShortAnswer(q.correctAnswer) ? 'text-emerald-800' : 'text-slate-600'}`}>Đáp án đúng: {q.correctAnswer}</p>}
                  </div>}

                  {q.mode === 'essay' && <div className="space-y-2">
                    <label className="block text-xs font-medium text-slate-700" htmlFor={`essay-${q.id}-${idx}`}>Bài làm tự luận</label>
                    <textarea id={`essay-${q.id}-${idx}`} rows={4} disabled={submitted} value={chosen ?? ''}
                      onChange={(event) => setAnswers((prev) => ({ ...prev, [idx]: event.target.value }))}
                      className="w-full rounded-xl border border-slate-200 bg-white p-3 text-sm" />
                    <p className="text-[11px] text-slate-500">Phần tự luận không được tính vào điểm tự chấm trong bản trình diễn.</p>
                  </div>}

                  {submitted && q.mode === 'abcd' && q.explanation && <div className="text-xs text-teal-800 bg-teal-50/80 border border-teal-200/70 px-3 py-2 rounded-lg"><strong>Giải thích:</strong> <MathText text={q.explanation} /></div>}
                </div>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-slate-100">
            <span className="text-xs text-slate-500">
              Đã trả lời {answeredUnits}/{scoreInfo.total} ý/câu có chấm tự động
            </span>

            {!submitted ? (
              <button
                type="button"
                onClick={() => setSubmitted(true)}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-violet-600 hover:bg-violet-700 text-white text-xs font-semibold cursor-pointer"
              >
                <CheckCircle2 className="w-4 h-4" />
                <span>Nộp bài</span>
              </button>
            ) : (
              <div className="flex items-center gap-3">
                <span className="text-sm font-bold text-violet-700">
                  Kết quả mô phỏng: {scoreInfo.score10}/10 ({scoreInfo.correct}/{scoreInfo.total} ý/câu đúng)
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
                Hồ sơ năng lực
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
              <span>Xuất kết quả</span>
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
            <div className="p-4 rounded-xl bg-violet-50/70 border border-violet-200/70">
              <div className="text-violet-700 font-medium">Điểm </div>
              <div className="text-2xl font-extrabold font-mono text-slate-900 mt-1">
                {scoreInfo.score10} / 10
              </div>
              <div className="text-slate-600 mt-0.5">
                Đúng {scoreInfo.correct}/{scoreInfo.total} câu/ý được chấm tự động
              </div>
            </div>

            <div className="p-4 rounded-xl bg-teal-50/70 border border-teal-200/70">
              <div className="text-teal-700 font-medium">Đánh giá khả năng</div>
              <div className="text-lg font-bold text-slate-900 mt-1">{scoreInfo.level}</div>
              <div className="text-slate-600 mt-0.5">
                Chỉ số năng lực: {scoreInfo.masteryIndex >= 0 ? `+${scoreInfo.masteryIndex}` : scoreInfo.masteryIndex}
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
              Mức thành thạo theo chuyên đề (%)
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
