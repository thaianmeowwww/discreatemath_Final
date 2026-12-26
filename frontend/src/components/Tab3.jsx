// src/components/Tab3.jsx
import React, { useEffect, useId, useRef, useState } from 'react';
import { generateExam, downloadExamPDF, downloadGradingTemplate } from '../services/api';
import { DISCRETE_MATH_QUESTIONS } from '../data/discreteMathDemoData';
import { THPT_MATH_2026_META, THPT_MATH_2026_QUESTIONS } from '../data/thptMath2026DemoData';
import {
  Shuffle,
  Printer,
  FileCheck,
  CheckCircle2,
  Clock,
  ArrowRight,
  CheckSquare,
  Square,
  Cpu,
} from 'lucide-react';
import {
  generateExamCodes,
  countDerangements,
  buildCustomModeExam,
  QUESTION_MODES,
} from '../core/assessmentCore';
import { printProfessionalExamPDF, printOmrSheetPDF } from '../utils/examExporter';
import MathText from './MathText';
import QrBadge from './QrBadge';
import ExamWorkflow from './ExamWorkflow';

const PRESET_MODES = [
  {
    id: 'thpt_2026_math',
    duration: 90,
    label: 'Toán · cấu trúc tốt nghiệp 2026',
    subjectName: THPT_MATH_2026_META.subjectName,
    examTitle: THPT_MATH_2026_META.examTitle,
    active: { abcd: true, tf4: true, short: true, essay: false },
    counts: { abcd: 12, tf4: 4, short: 6, essay: 0 },
  },
  {
    id: 'discrete_math',
    label: 'Toán rời rạc đủ 4 dạng',
    isDiscrete: true,
    active: { abcd: true, tf4: true, short: true, essay: true },
    counts: { abcd: 8, tf4: 4, short: 5, essay: 3 },
  },
  {
    id: 'thpt',
    duration: 90,
    label: 'Tốt nghiệp THPT · Toán',
    isDiscrete: false,
    active: { abcd: true, tf4: true, short: true, essay: false },
    counts: { abcd: 12, tf4: 4, short: 6, essay: 0 },
  },
  {
    id: 'physics',
    duration: 50,
    label: 'Tốt nghiệp THPT · Vật lí',
    active: { abcd: true, tf4: true, short: true, essay: false },
    counts: { abcd: 18, tf4: 4, short: 6, essay: 0 },
  },
  {
    id: 'tn_tl',
    label: 'Kết thúc học phần · Đề hỗn hợp',
    isDiscrete: false,
    active: { abcd: true, tf4: false, short: false, essay: true },
    counts: { abcd: 10, tf4: 0, short: 0, essay: 2 },
  },
  {
    id: 'abcd_only',
    label: 'Chỉ trắc nghiệm ',
    isDiscrete: false,
    active: { abcd: true, tf4: false, short: false, essay: false },
    counts: { abcd: 20, tf4: 0, short: 0, essay: 0 },
  },
];

export default function Tab3({
  isDemo,
  backendOnline,
  baseQuestions = [],
  examData = { codes: [], hammingMatrix: [], actualMinDist: 0 },
  setExamData,
  numCodes = 6,
  examTitle,
  setExamTitle,
  examDate,
  setExamDate,
  subjectName,
  setSubjectName,
  seatingData,
  roomConfig,
  irtData,
  onProceedSeating,
  onNavigateQuestions,
}) {
  const [draftCodes, setDraftCodes] = useState(numCodes);
  const [selectedPresetId, setSelectedPresetId] = useState(examData.preset ?? (examData.imported || examData.matrixCells ? 'source' : 'discrete_math'));
  const [modeCounts, setModeCounts] = useState(() => Object.fromEntries(QUESTION_MODES.map(({ key }) =>
    [key, baseQuestions.filter(q => (q.mode || 'abcd') === key).length]
  )));
  const [activeModes, setActiveModes] = useState(() => Object.fromEntries(QUESTION_MODES.map(({ key }) => [key, modeCounts[key] > 0])));
  const [error, setError] = useState(examData.error);
  const [busy, setBusy] = useState(false);
  const [dirty, setDirty] = useState(!!examData.pending);
  const task = useRef(null);
  useEffect(() => () => task.current?.abort(), []);
  const [algoMode, setAlgoMode] = useState(examData.algoMode || 'latin');
  const [minDistance, setMinDistance] = useState(examData.targetD || 1);
  const [selectedPreviewCode, setSelectedPreviewCode] = useState(0);
  const [durationMinutes, setDurationMinutes] = useState(examData.durationMinutes ?? 90);
  const [execTime, setExecTime] = useState('—');
  const [copyFeedback, setCopyFeedback] = useState(null);
  const examIdInput = useId();

  const codesList = Array.isArray(examData?.codes) ? examData.codes : [];
  const hammingMatrix = Array.isArray(examData?.hammingMatrix) ? examData.hammingMatrix : [];

  const copyExamId = async () => {
    const id = examData.examId;
    try {
      await navigator.clipboard.writeText(id);
      setCopyFeedback({ id, message: 'Đã sao chép ID kỳ thi.' });
    } catch {
      setCopyFeedback({ id, message: 'Hãy chọn và sao chép ID trong ô bên cạnh.' });
    }
  };

  const activeModeKeys = QUESTION_MODES.filter((m) => activeModes[m.key]).map((m) => m.key);
  const totalSelectedQuestions = QUESTION_MODES.reduce(
    (sum, m) => sum + (activeModes[m.key] ? Math.max(1, Number(modeCounts[m.key] || 1)) : 0),
    0
  );

  const toggleModeCheckbox = (key) => {
    setDirty(true);
    setSelectedPresetId('custom');
    setModeCounts(prev => ({ ...prev, [key]: prev[key] || 1 }));
    setActiveModes((prev) => {
      const next = { ...prev, [key]: !prev[key] };
      if (!Object.values(next).some(Boolean)) return prev;
      return next;
    });
  };

  const source = !isDemo || selectedPresetId === 'source';
  const serverMode = !isDemo || (backendOnline && activeModeKeys.length === 1 && activeModes.abcd && !(source && examData.imported));
  const applyPreset = (preset) => {
    setSelectedPresetId(preset.id);
    setActiveModes(preset.active);
    setModeCounts(preset.counts);
    if (preset.duration) setDurationMinutes(preset.duration);
    if (preset.subjectName) setSubjectName(preset.subjectName);
    if (preset.examTitle) setExamTitle(preset.examTitle);
    setMinDistance(preset.counts.abcd || 1);
    setDirty(true);
    setError('');
  };

  const handleGenerate = async () => {
    const started = performance.now();
    const controller = new AbortController();
    task.current = controller;
    setBusy(true);
    setError('');
    try {
      const q = totalSelectedQuestions;
      const wholeCounts = activeModeKeys.every(k => Number.isInteger(modeCounts[k]));
      if (!wholeCounts || q < 2 || q > 100 || !Number.isInteger(minDistance) ||
          minDistance > q || !Number.isInteger(draftCodes)) {
        throw Error('Cần 2–100 câu, số mã nguyên và khoảng cách từ 1 đến số câu.');
      }
      let result;
      if (serverMode) {
        result = await generateExam({
          num_questions: q, num_codes: draftCodes, min_distance: minDistance,
          matrix_cells: source ? examData.matrixCells : undefined,
          question_ids: !isDemo && !examData.matrixCells ? baseQuestions.map(q => q.id) : undefined,
          bank_scope: isDemo ? 'seed' : 'imported',
          exam_title: examTitle.trim() || 'KỲ THI', subject_name: subjectName.trim() || 'Môn học tổng hợp',
          exam_date: examDate || undefined, duration_minutes: durationMinutes,
        }, controller.signal);
      } else {
        const questionBank = selectedPresetId === 'thpt_2026_math'
          ? THPT_MATH_2026_QUESTIONS
          : DISCRETE_MATH_QUESTIONS;
        const questions = source ? baseQuestions : buildCustomModeExam(questionBank, activeModes, modeCounts);
        if (questions.length !== q) throw Error('Không đủ câu hỏi cho cấu trúc đã chọn.');
        result = generateExamCodes(questions, draftCodes, minDistance, algoMode);
        if (result.error) throw Error(result.error);
        result = { ...result, questions, imported: source && examData.imported };
      }
      if (controller.signal.aborted) return;
      setExecTime((performance.now() - started).toFixed(2));
      setExamData({ ...result, preset: selectedPresetId, algoMode, durationMinutes });
      setSelectedPreviewCode(0);
      setDirty(false);
    } catch (err) {
      if (!controller.signal.aborted) setError(err.message);
    } finally {
      if (!controller.signal.aborted) setBusy(false);
    }
  };

  const previewCode = codesList[selectedPreviewCode] || codesList[0];
  const q = previewCode?.items?.length || baseQuestions.length || totalSelectedQuestions;

  const effectiveSubject =
    selectedPresetId === 'thpt_2026_math'
      ? THPT_MATH_2026_META.subjectName
      : selectedPresetId === 'discrete_math'
      ? 'Toán rời rạc'
      : subjectName || 'Môn học hiện hành';
  const workflowStage = !examData.pending && codesList.length ? 3 : 2;

  const handlePrintAllCodesPDF = async (document = 'papers') => {
    if (examData.examId) {
      try { await downloadExamPDF(examData.examId, document); }
      catch (err) { setError(err.message); }
      return;
    }
    printProfessionalExamPDF({
      codes: codesList,
      hammingMatrix,
      actualMinDist: examData?.actualMinDist ?? q,
      examTitle: examTitle || 'ĐỀ KIỂM TRA',
      subjectName: effectiveSubject,
      durationMinutes,
      examDate: examDate || '2026-12-20',
      includeAnswerKey: document === 'answers',
      includeStatistics: false,
      answersOnly: document === 'answers',
      seatingData,
      roomConfig,
      irtData,
    });
  };

  const handlePrintSingleCodePDF = () => {
    if (!previewCode) return;
    printProfessionalExamPDF({
      codes: [previewCode],
      examTitle: examTitle || 'ĐỀ KIỂM TRA',
      subjectName: effectiveSubject,
      durationMinutes,
      examDate: examDate || '2026-12-20',
      includeAnswerKey: false,
      includeStatistics: false,
    });
  };

  return (
    <div className="space-y-5 leading-relaxed">
      <ExamWorkflow isDemo={isDemo} stage={workflowStage} questionCount={baseQuestions.length} />
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
      <details className="col-span-full min-w-0 rounded-2xl border border-violet-100 bg-white p-4 sm:p-5">
        <summary className="cursor-pointer py-2 font-semibold text-violet-950">Tham khảo cấu trúc đề theo kỳ thi</summary>
        <div className="mt-3 grid gap-3 text-sm text-slate-700 md:grid-cols-3">
          <section className="rounded-xl bg-violet-50 p-3">
            <h4 className="font-semibold text-slate-900">Tốt nghiệp THPT</h4>
            <p className="mt-1">Theo bộ đề tham khảo 2025. Toán có 12 câu chọn đáp án, 4 câu đúng/sai, 6 câu trả lời ngắn. Vật lí có 18, 4 và 6. Các ý đúng/sai đi cùng câu. Ngữ văn chia đọc hiểu và viết. Tiếng Anh có 40 câu, gồm các nhóm dùng chung đoạn văn.</p>
          </section>
          <section className="rounded-xl bg-sky-50 p-3">
            <h4 className="font-semibold text-slate-900">IELTS Academic</h4>
            <p className="mt-1">Listening và Reading mỗi kỹ năng 40 câu. Writing có 2 bài, Speaking có 3 phần. Các câu dùng chung bài đọc hoặc bản nghe cần giữ liên kết với ngữ liệu. Writing và Speaking cần chấm theo tiêu chí riêng.</p>
            <a className="mt-2 inline-block text-violet-800 underline" href="https://ielts.org/take-a-test/test-types/ielts-academic-test">Cấu trúc từ IELTS</a>
          </section>
          <section className="rounded-xl bg-teal-50 p-3">
            <h4 className="font-semibold text-slate-900">Kết thúc học phần</h4>
            <p className="mt-1">Chọn số câu theo đề cương học phần. Đề hỗn hợp mô phỏng 10 câu trắc nghiệm và 2 câu tự luận. Phần tự luận có thể dùng thang điểm và hướng dẫn chấm riêng.</p>
          </section>
        </div>
        <p className="mt-3 text-xs text-slate-600">Các mẫu chọn nhanh dùng dữ liệu trình diễn. Các cấu trúc có ngữ liệu chung hoặc chấm theo tiêu chí là tài liệu tham khảo.</p>
      </details>
      <div className="lg:col-span-5 bg-white rounded-2xl p-6 border border-slate-200/80 shadow-2xs space-y-4">
        <div>
          <span className="px-2.5 py-0.5 rounded-full bg-violet-50 text-violet-700 border border-violet-200/80 text-xs font-medium">
            Bước 2 · Tạo mã đề
          </span>
          <h3 className="text-base font-bold text-slate-900 mt-1.5">
            Chọn cấu trúc, số mã và khoảng cách
          </h3>
          <p className="text-xs text-slate-500 mt-0.5">
            {isDemo ? 'Chọn một mẫu có sẵn, hoặc chỉnh số câu theo từng dạng. Mã chỉ được tạo sau khi bấm nút bên dưới.' : 'Dùng đúng các câu đã chọn ở bước 1. Điều chỉnh số mã rồi tạo mã đề.'}
          </p>
          {onNavigateQuestions && <button type="button" onClick={onNavigateQuestions}
            className="mt-2 text-xs font-semibold text-violet-800 underline decoration-violet-300 underline-offset-2">
            Quay lại bước 1 · Chọn câu hỏi
          </button>}
        </div>

        {isDemo && <div className="flex flex-wrap gap-1.5">
          {PRESET_MODES.map((p) => {
            const isSelected = selectedPresetId === p.id;
            return (
              <button
                key={p.id}
                type="button"
                disabled={busy}
                onClick={() => applyPreset(p)}
                className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-full border text-[11px] font-medium cursor-pointer transition ${
                  isSelected
                    ? 'bg-violet-600 text-white border-violet-600 shadow-2xs'
                    : 'bg-slate-50 hover:bg-violet-50 hover:text-violet-800 hover:border-violet-200 border-slate-200 text-slate-700'
                }`}
              >
                {p.isDiscrete && <Cpu className="w-3 h-3" />}
                <span>{p.label}</span>
              </button>
            );
          })}
        </div>}

        {isDemo && selectedPresetId === 'thpt_2026_math' && <p className="-mt-2 rounded-xl border border-sky-100 bg-sky-50 px-3 py-2 text-xs leading-relaxed text-sky-900">
          Bộ luyện tập gồm 12 câu trắc nghiệm, 4 câu đúng/sai (giữ 4 ý trong mỗi câu) và 6 câu trả lời ngắn, thời gian 90 phút. Câu hỏi được biên soạn theo cấu trúc trong đề Toán 2026 bạn cung cấp, không phải đề thi chính thức.
        </p>}

        <div className="p-3.5 rounded-xl bg-slate-50/90 border border-slate-200/80 space-y-2.5">
          <div className="flex items-center justify-between text-xs font-medium text-slate-700">
            <span>Dạng câu hỏi đưa vào đề</span>
            <span className="font-mono font-semibold text-violet-700">
              Tổng {totalSelectedQuestions} câu
            </span>
          </div>

          {QUESTION_MODES.filter(m => isDemo || m.key === 'abcd').map((m) => {
            const isChecked = !!activeModes[m.key];
            return (
              <div
                key={m.key}
                className={`flex items-center justify-between gap-2 p-2 rounded-lg border transition ${
                  isChecked
                    ? 'bg-white border-violet-200 text-slate-900'
                    : 'bg-slate-100/60 border-transparent text-slate-400'
                }`}
              >
                <button
                  type="button"
                  disabled={busy || source}
                  onClick={() => toggleModeCheckbox(m.key)}
                  className="flex items-center gap-2 text-xs font-medium text-left cursor-pointer flex-1"
                >
                  {isChecked ? (
                    <CheckSquare className="w-4 h-4 text-violet-600 shrink-0" />
                  ) : (
                    <Square className="w-4 h-4 text-slate-400 shrink-0" />
                  )}
                  <span>{m.label}</span>
                </button>

                <div className="flex items-center gap-1">
                  <input
                    type="number"
                    min="1"
                    max="100"
                    disabled={!isChecked || busy || source}
                    value={modeCounts[m.key]}
                    onChange={(e) => {
                      setDirty(true);
                      setSelectedPresetId('custom');
                      setModeCounts((prev) => ({
                        ...prev,
                        [m.key]: Math.max(1, Math.min(100, Number(e.target.value))),
                      }));
                    }}
                    className="w-14 px-2 py-1 rounded-md bg-slate-50 border border-slate-200 font-mono text-xs font-semibold text-center disabled:opacity-40"
                  />
                  <span className="text-[11px] text-slate-500">câu</span>
                </div>
              </div>
            );
          })}
        </div>

        <fieldset disabled={busy} className="space-y-3 text-xs" onChange={() => setDirty(true)}>
          {!isDemo && <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <label className="grid gap-1">Tên kỳ thi
              <input type="text" maxLength="160" value={examTitle} onChange={e => setExamTitle(e.target.value)} className="rounded-xl border border-slate-200 p-2" />
            </label>
            <label className="grid gap-1">Môn học
              <input type="text" maxLength="120" value={subjectName} onChange={e => setSubjectName(e.target.value)} className="rounded-xl border border-slate-200 p-2" />
            </label>
            <label className="grid gap-1">Ngày thi
              <input type="date" value={examDate} onChange={e => setExamDate(e.target.value)} className="rounded-xl border border-slate-200 p-2" />
            </label>
          </div>}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block font-medium text-slate-700 mb-1">Số mã đề</label>
              <input
                type="number"
                aria-label="Số mã đề"
                min="1"
                max="24"
                value={draftCodes}
                onChange={(e) => setDraftCodes(Math.max(1, Math.min(24, Number(e.target.value))))}
                className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 font-mono font-semibold text-slate-900"
              />
            </div>
            <div>
              <label className="block font-medium text-slate-700 mb-1">Số câu khác tối thiểu</label>
              <input
                type="number"
                aria-label="Số câu khác tối thiểu"
                min={1}
                max={totalSelectedQuestions}
                value={minDistance}
                onChange={(e) => setMinDistance(Math.max(1, Number(e.target.value)))}
                className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 font-mono font-semibold text-slate-900"
              />
            </div>
            <div>
              <label className="block font-medium text-slate-700 mb-1">Thời gian làm bài</label>
              <input
                type="number"
                aria-label="Thời gian làm bài"
                min="15"
                max="180"
                step="5"
                value={durationMinutes}
                onChange={(e) => setDurationMinutes(Number(e.target.value))}
                className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 font-mono font-semibold text-slate-900"
              />
            </div>
          </div>

          <div>
            {serverMode ? <p>Đề ABCD từ ngân hàng trên máy chủ{source ? ' theo ma trận đã chọn' : ''}. Dùng cùng bộ mã để tải PDF và chấm CSV.</p> : <>
            <label className="block font-medium text-slate-700 mb-1">{source ? 'Đề đã nhập' : 'Đề hỗn hợp mẫu'} · Đảo thứ tự cục bộ</label>
            <select
              value={algoMode}
              onChange={(e) => setAlgoMode(e.target.value)}
              className="w-full px-3.5 py-2 rounded-xl bg-slate-50 border border-slate-200 text-slate-800"
            >
              <option value="latin">Xoay vòng đều giữa các mã</option>
              <option value="greedy">Ngẫu nhiên có kiểm soát độ lệch</option>
            </select></>}
          </div>

          <div className="px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200/70 flex items-center justify-between text-slate-600">
            <span>
              Tổ hợp đảo: {q > 0 && q <= 10 ? `${countDerangements(q).toLocaleString()} cách` : 'Rất đa dạng'}
            </span>
            <span className="font-mono font-semibold text-teal-700 flex items-center gap-1">
              <Clock className="w-3.5 h-3.5" /> {execTime} ms
            </span>
          </div>
        </fieldset>

        <button
          type="button"
          disabled={busy || (!isDemo && baseQuestions.length < 2)}
          onClick={handleGenerate}
          className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-full bg-violet-50 hover:bg-violet-100 text-violet-800 border border-violet-200 text-xs font-semibold transition cursor-pointer"
        >
          <Shuffle className="w-4 h-4" />
            <span>{busy ? 'Đang sinh đề…' : `Tạo ${draftCodes} mã đề`}</span>
        </button>
        {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
        {dirty && <p className="text-xs text-amber-800">Cấu hình chưa được áp dụng. Bản xem trước vẫn là bộ mã trước đó.</p>}

        <div className="border-t border-slate-100 pt-3">
          <h4 className="text-sm font-bold text-slate-900">Bước 3 · Kiểm tra và xuất đề</h4>
          <p className="mt-1 text-xs text-slate-600">Tạo mã xong, xem ma trận khoảng cách bên dưới rồi tải PDF phát thi và PDF đáp án.</p>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          <button
            type="button"
            disabled={dirty || busy || !previewCode}
            onClick={() => handlePrintAllCodesPDF('papers')}
            className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 rounded-full bg-violet-600 hover:bg-violet-700 text-white text-xs font-semibold transition cursor-pointer"
          >
            <Printer className="w-4 h-4 shrink-0" />
            <span>PDF phát thi · Tất cả mã</span>
          </button>

          <button type="button" disabled={dirty || busy || !previewCode} onClick={() => handlePrintAllCodesPDF('answers')}
            className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 rounded-full bg-white border border-slate-200 text-slate-700 text-xs font-semibold">
            <FileCheck className="w-4 h-4" /> PDF đáp án
          </button>

          <button
            type="button"
            disabled={dirty || busy || !previewCode}
            onClick={handlePrintSingleCodePDF}
            className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 rounded-full bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 text-xs font-medium transition cursor-pointer"
          >
            <FileCheck className="w-4 h-4 shrink-0 text-slate-500" />
            <span>In {previewCode?.codeId || 'Mã 101'}</span>
          </button>
        </div>

        {examData.examId && (
          <div className="space-y-2">
            <label htmlFor={examIdInput} className="block text-sm font-semibold text-slate-700">ID kỳ thi hiện tại</label>
            <div className="flex flex-wrap gap-2">
              <input id={examIdInput} readOnly value={examData.examId}
                onFocus={event => event.target.select()}
                className="min-w-0 flex-1 rounded-lg border border-slate-200 px-3 py-2 font-mono text-sm text-slate-700" />
              <button type="button" onClick={copyExamId}
                className="rounded-lg border border-slate-200 px-3 py-2 text-sm font-semibold text-violet-800">
                Sao chép ID
              </button>
            </div>
            <p role="status" className="text-sm text-slate-600">{copyFeedback?.id === examData.examId ? copyFeedback.message : ''}</p>
          </div>
        )}

        {examData.examId && (
          <button type="button" disabled={dirty || busy} onClick={() => downloadGradingTemplate(examData, seatingData?.roster)}
            className="w-full rounded-full border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-700">
            Tải mẫu CSV chấm bài có exam_id
          </button>
        )}

        <button
          type="button"
          disabled={dirty || busy || !previewCode || !previewCode.items.some(item => item.mode === 'abcd')}
          onClick={() =>
            printOmrSheetPDF({
              totalQuestions: previewCode.items.filter(item => item.mode === 'abcd').length,
              subjectName: effectiveSubject,
              examTitle: examTitle || 'KỲ THI KẾT THÚC HỌC PHẦN',
              examId: examData.examId,
            })
          }
          className="w-full inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-full bg-teal-50 hover:bg-teal-100 text-teal-800 border border-teal-200 text-xs font-semibold transition cursor-pointer"
        >
          <Printer className="w-3.5 h-3.5 shrink-0" />
          <span>In phiếu trả lời trắc nghiệm</span>
        </button>

        <button
          type="button"
          disabled={dirty || busy || !previewCode}
          onClick={() => onProceedSeating?.()}
          className="w-full inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-full bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold transition cursor-pointer"
        >
          <span>Sang phần Xếp chỗ</span>
          <ArrowRight className="w-3.5 h-3.5" />
        </button>
      </div>

      <div className="lg:col-span-7 bg-white rounded-2xl p-6 border border-slate-200/80 shadow-2xs space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="font-bold text-base text-slate-900">
              Số câu khác vị trí giữa từng cặp mã đề
            </h3>
            <p className="text-xs text-slate-500">
              Chế độ:{' '}
              <b>
                {QUESTION_MODES.filter(m => baseQuestions.some(item => (item.mode || 'abcd') === m.key)).map(m => m.key)
                  .map((k) => QUESTION_MODES.find((m) => m.key === k)?.shortTag)
                  .join(' + ')}
              </b>{' '}
              • Mức chênh lệch thấp nhất: <b>{examData?.actualMinDist ?? 0} câu</b>
              {examData?.seed != null && <> • Mã tạo lại cùng thứ tự câu: <b className="font-mono">{examData.seed}</b></>}
            </p>
          </div>
          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-teal-50 text-teal-700 border border-teal-200/70 text-xs font-medium">
            <CheckCircle2 className="w-3.5 h-3.5" /> {codesList.length} mã · {q} câu
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-center text-xs border-collapse">
            <thead>
              <tr>
                <th className="p-1.5 text-slate-400 font-medium">Mã đề</th>
                {codesList.map((c) => (
                  <th key={c.codeId} className="p-1.5 font-semibold text-slate-700">
                    {c.codeId}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {hammingMatrix.map((row, rIdx) => (
                <tr key={rIdx}>
                  <td className="p-1.5 font-semibold text-slate-700">
                    {codesList[rIdx]?.codeId || `Mã ${101 + rIdx}`}
                  </td>
                  {row.map((val, cIdx) => (
                    <td key={cIdx} className="p-1">
                      <div
                        title={rIdx === cIdx ? 'Cùng mã đề' : `Khác nhau ${val}/${q} câu`}
                        style={
                          rIdx === cIdx
                            ? undefined
                            : {
                                backgroundColor: `rgba(124, 58, 237, ${(0.12 + 0.65 * Math.min(1, val / Math.max(1, q))).toFixed(2)})`,
                                color: val / Math.max(1, q) >= 0.72 ? '#ffffff' : '#3b0764',
                              }
                        }
                        className={`py-1.5 rounded-lg font-mono font-semibold transition ${
                          rIdx === cIdx ? 'bg-slate-100 text-slate-400' : 'border border-violet-300/50'
                        }`}
                      >
                        {val}
                      </div>
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="space-y-3 pt-2 border-t border-slate-100">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2.5"><span className="text-xs font-semibold text-slate-800">Xem trước đề đã tráo</span>{previewCode && <QrBadge value={`VJU | ${previewCode.codeId} | ${effectiveSubject}`} size={56} />}</div>
            <div className="flex flex-wrap gap-1.5">
              {codesList.map((c, idx) => (
                <button
                  key={c.codeId}
                  type="button"
                  onClick={() => setSelectedPreviewCode(idx)}
                  className={`px-2.5 py-1 rounded-full text-xs font-medium cursor-pointer transition ${
                    selectedPreviewCode === idx
                      ? 'bg-violet-600 text-white'
                      : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                  }`}
                >
                  {c.codeId}
                </button>
              ))}
            </div>
          </div>

          {previewCode && (
            <div className="max-h-80 overflow-y-auto rounded-xl border border-slate-200/80 p-3.5 bg-slate-50/60 space-y-2.5">
              {previewCode.items.map((it) => {
                const modeBadge =
                  it.mode === 'tf4'
                    ? 'Đúng/Sai'
                    : it.mode === 'short'
                    ? 'Trả lời ngắn'
                    : it.mode === 'essay'
                    ? 'Tự luận'
                    : 'Trắc nghiệm';

                return (
                  <div
                    key={it.newPos}
                    className="bg-white p-3 rounded-xl border border-slate-200/70 text-xs space-y-1.5"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="font-medium text-slate-800">
                        <span className="inline-block mr-1.5 px-1.5 py-0.5 rounded bg-slate-100 text-slate-600 text-[10px]">
                          {modeBadge}
                        </span>
                        <span className="text-violet-700 font-semibold">
                          Câu {it.partPos || it.newPos}:
                        </span>{' '}
                        <MathText text={it.content} />
                      </div>
                      {it.mode !== 'essay' && (
                        <span className="shrink-0 px-2 py-0.5 rounded-full bg-teal-50 text-teal-800 border border-teal-200 font-mono text-[10px] font-semibold">
                          Đáp án: {it.correctAnswer}
                        </span>
                      )}
                    </div>

                    {it.mode === 'abcd' && it.shuffledOptions?.length > 0 && (
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-1 text-[11px] text-slate-600 pl-2">
                        <div>
                          <b>A.</b> {it.shuffledOptions[0]}
                        </div>
                        <div>
                          <b>B.</b> {it.shuffledOptions[1]}
                        </div>
                        <div>
                          <b>C.</b> {it.shuffledOptions[2]}
                        </div>
                        <div>
                          <b>D.</b> {it.shuffledOptions[3]}
                        </div>
                      </div>
                    )}

                    {it.mode === 'tf4' && it.shuffledSubs?.length > 0 && (
                      <div className="space-y-1 text-[11px] text-slate-600 pl-2">
                        {it.shuffledSubs.map((sub, sIdx) => (
                          <div key={sIdx} className="flex items-center justify-between gap-2">
                            <span>
                              <b>{['a)', 'b)', 'c)', 'd)'][sIdx]}</b> {sub}
                            </span>
                            <span className="font-mono text-[10px] text-slate-500">
                              [{it.shuffledSubAns[sIdx]}]
                            </span>
                          </div>
                        ))}
                      </div>
                    )}

                    {it.mode === 'short' && (
                      <div className="text-[11px] text-slate-500 pl-2">
                        Đáp án:{' '}
                        <span className="font-mono font-semibold text-slate-800">
                          {it.correctAnswer}
                        </span>
                      </div>
                    )}

                    {it.mode === 'essay' && (
                      <div className="text-[11px] text-slate-500 pl-2 italic">
                        Gợi ý: {it.correctAnswer}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
    </div>
  );
}
