// src/components/Tab2.jsx
import React, { useState, useMemo } from 'react';
import {
  Search,
  PlusCircle,
  Database,
  CheckCircle2,
  Sliders,
  ArrowRight,
  FileUp,
  ClipboardPaste,
  Download,
} from 'lucide-react';
import { generateQuestionBank, generateParameterizedQuestion } from '../core/assessmentCore';
import { fetchQuestionBank, importQuestions, generateParameterizedQuestions } from '../services/api';
import { parseRawExamText, parseUploadedExamFile } from '../utils/examExporter';
import ExamWorkflow from './ExamWorkflow';

export default function Tab2({
  isDemo,
  questions = [],
  setQuestions,
  onLockBaseExam,
  subjectName,
  setSubjectName,
}) {
  const safeQuestions = useMemo(() => Array.isArray(questions) ? questions : [], [questions]);

  const [query, setQuery] = useState('');
  const [topicFilter, setTopicFilter] = useState('Tất cả');
  const [levelFilter, setLevelFilter] = useState('Tất cả');
  const [page, setPage] = useState(1);
  const pageSize = 8;

  const [externalSubject, setExternalSubject] = useState(
    subjectName || ''
  );
  const [rawPasteText, setRawPasteText] = useState('');
  const [importNotice, setImportNotice] = useState('');

  const [matrix, setMatrix] = useState({});
  const [busy, setBusy] = useState(false);
  const [sampleCount, setSampleCount] = useState(10);
  const [sampleSeed, setSampleSeed] = useState(42);

  const groups = useMemo(() => {
    const cells = new Map();
    for (const q of safeQuestions) {
      const key = JSON.stringify([q.topic, q.level]);
      if (!cells.has(key)) cells.set(key, { key, topic: q.topic, level: q.level, questions: [] });
      cells.get(key).questions.push(q);
    }
    return [...cells.values()];
  }, [safeQuestions]);

  const [paramQ, setParamQ] = useState(() => generateParameterizedQuestion(7));

  const topicsList = useMemo(() => {
    const set = new Set(safeQuestions.map((q) => q.topic).filter(Boolean));
    return ['Tất cả', ...Array.from(set)];
  }, [safeQuestions]);

  const filtered = useMemo(() => {
    return safeQuestions.filter((q) => {
      const matchQuery =
        String(q.id || '').toLowerCase().includes(query.toLowerCase()) ||
        String(q.content || '').toLowerCase().includes(query.toLowerCase());
      const matchTopic = topicFilter === 'Tất cả' || q.topic === topicFilter;
      const matchLevel = levelFilter === 'Tất cả' || q.level === levelFilter;
      return matchQuery && matchTopic && matchLevel;
    });
  }, [safeQuestions, query, topicFilter, levelFilter]);

  const paged = filtered.slice((page - 1) * pageSize, page * pageSize);
  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const totalMatrixQuestions = Object.values(matrix).reduce((a, b) => a + b, 0);

  const saveImported = async (parsed) => {
    if (!parsed.length) throw Error('Tệp không có câu hỏi.');
    const subject = externalSubject.trim() || 'Môn học nhập ngoài';
    const prepared = await Promise.all(parsed.map(async (q) => {
      const { topic, level, content, options, answer } = q;
      if (!/^[ABCD]$/.test(answer) || !options['ABCD'.indexOf(answer)]) {
        throw Error('Câu hỏi thiếu đáp án hợp lệ: ' + content.slice(0, 60));
      }
      const bytes = new TextEncoder().encode(JSON.stringify([topic, level, content, options, answer]));
      // The same question can be uploaded again without creating a duplicate.
      const hash = await crypto.subtle.digest('SHA-256', bytes);
      const id = 'EXT-' + Array.from(new Uint8Array(hash), byte => byte.toString(16).padStart(2, '0')).join('');
      return { id, topic, level, content, options, answer, a_param: q.aParam, b_param: q.bParam };
    }));
    const questions = [...new Map(prepared.map(q => [q.id, q])).values()];
    const result = await importQuestions(questions);
    const updated = await fetchQuestionBank('imported');
    setQuestions(updated);
    setSubjectName?.(subject);
    setImportNotice('Đã lưu ' + result.added_count + ' câu mới. Chọn chủ đề và mức độ trong ma trận để ra đề.');
  };

  const runBankAction = async (action) => {
    setBusy(true);
    setImportNotice('');
    try {
      await action();
    } catch (err) {
      setImportNotice('Không thể cập nhật ngân hàng. ' + err.message);
    } finally {
      setBusy(false);
    }
  };

  const handleImportFromText = () => runBankAction(() => saveImported(
    parseRawExamText(rawPasteText, externalSubject.trim() || 'Môn học nhập ngoài')
  ));

  const handleFileUpload = (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    runBankAction(async () => saveImported(parseUploadedExamFile(
      file.name, await file.text(), externalSubject.trim() || 'Môn học nhập ngoài'
    )));
  };

  const handleGenerateParameterized = () => runBankAction(async () => {
    const result = await generateParameterizedQuestions(sampleCount, sampleSeed);
    setQuestions(await fetchQuestionBank('imported'));
    setImportNotice('Đã sinh ' + result.parameterized_count + ' câu khác nhau, thêm ' + result.added_count + ' câu mới vào ngân hàng.');
  });

  const handleDownloadSampleCSV = () => {
    const csvContent =
      '\uFEFFCauHoi,A,B,C,D,DapAn,ChuDe\n' +
      '"Hàm số y = x^2 đạt cực tiểu tại điểm nào?","x = 0","x = 1","x = -1","x = 2","A","Giải tích 1"\n' +
      '"Đơn vị đo cường độ dòng điện trong hệ SI là gì?","Vôn (V)","Ampe (A)","Ôm (Ω)","Oát (W)","B","Vật lý đại cương"\n' +
      '"Ngôn ngữ lập trình nào chạy trực tiếp trên trình duyệt?","Python","C++","JavaScript","Java","C","Tin học cơ sở"\n' +
      '"Nước Việt Nam Dân chủ Cộng hòa ra đời năm nào?","1930","1945","1954","1975","B","Lịch sử Đảng"\n';
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'Mau_Nhap_De_Thi_Da_Mon.csv';
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 30000);
  };

  const [matrixError, setMatrixError] = useState('');
  const handleBuildExamFromMatrix = () => {
    const selected = [];
    const cells = [];
    for (const { key, topic, level, questions } of groups) {
      const count = matrix[key] || 0;
      if (!Number.isInteger(count) || count < 0 || count > questions.length) {
        setMatrixError(topic + ' / ' + level + ' có ' + questions.length + ' câu.');
        return;
      }
      if (!count) continue;
      selected.push(...questions.slice(0, count));
      cells.push({ topic, level, count });
    }
    if (selected.length < 2 || selected.length > 100) {
      setMatrixError('Tổng số câu phải từ 2 đến 100.');
      return;
    }
    const fromBank = selected.every(q => q.fromBank);
    setMatrixError('');
    onLockBaseExam?.(selected, subjectName || (isDemo ? 'Toán rời rạc' : 'Môn học tổng hợp'), fromBank ? cells : undefined);
  };

  return (
    <div className="space-y-6 leading-relaxed">
      <ExamWorkflow isDemo={isDemo} stage={1} questionCount={safeQuestions.length} />
      {!isDemo && <div className="bg-white rounded-2xl p-6 border border-slate-200/80 shadow-2xs space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-3.5">
          <div>
            <h3 className="text-base font-bold text-slate-900 mt-1.5">
              Nạp câu hỏi vào ngân hàng
            </h3>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleDownloadSampleCSV}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-slate-50 hover:bg-slate-100 border border-slate-200 text-xs font-medium text-slate-700 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5 text-slate-500" />
              <span>Tải tệp mẫu</span>
            </button>

            <label className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-violet-600 hover:bg-violet-700 text-white text-xs font-semibold cursor-pointer">
              <FileUp className="w-3.5 h-3.5" />
              <span>Tải đề lên</span>
              <input
                type="file"
                accept=".txt,.csv,.json"
                disabled={busy}
                onChange={handleFileUpload}
                className="hidden"
              />
            </label>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          <div className="lg:col-span-4 space-y-3">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Tên môn học:
              </label>
              <input
                type="text"
                value={externalSubject}
                onChange={(e) => setExternalSubject(e.target.value)}
                placeholder="VD: Giải tích 1, Triết học, Tiếng Anh..."
                className="w-full px-3.5 py-2 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-900 focus:bg-white focus:border-violet-500 focus:outline-none"
              />
            </div>

            <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/70 text-[11px] text-slate-600 space-y-1">
              <div className="font-semibold text-slate-800">Quy ước định dạng khi dán văn bản:</div>
              <div>
                • Mở đầu mỗi câu:{' '}
                <code className="font-mono font-medium text-slate-800">Câu 1: ...</code>
              </div>
              <div>
                • Các lựa chọn:{' '}
                <code className="font-mono font-medium text-slate-800">A. B. C. D.</code> xuống dòng
              </div>
              <div>
                • Dòng đáp án:{' '}
                <code className="font-mono font-medium text-slate-800">Đáp án: A</code> (hoặc B, C, D)
              </div>
            </div>

            <button
              type="button"
              disabled={busy}
              onClick={handleImportFromText}
              className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-full bg-violet-600 hover:bg-violet-700 text-white text-xs font-semibold shadow-2xs transition cursor-pointer"
            >
              <ClipboardPaste className="w-4 h-4" />
              <span>Nạp đề</span>
            </button>

            {importNotice && (
              <div className="text-xs font-medium text-violet-800 bg-violet-50 border border-violet-200 px-3 py-2 rounded-xl">
                <span role="status">{importNotice}</span>
              </div>
            )}
          </div>

          <div className="lg:col-span-8">
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Dán nội dung câu hỏi:
            </label>
            <textarea
              rows={8}
              value={rawPasteText}
              onChange={(e) => setRawPasteText(e.target.value)}
              className="w-full p-3.5 rounded-xl bg-slate-50 border border-slate-200 font-mono text-xs text-slate-800 leading-relaxed focus:bg-white focus:border-violet-500 focus:outline-none"
            />
          </div>
        </div>
      </div>}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-6 bg-white rounded-2xl p-6 border border-slate-200/80 shadow-2xs space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="font-bold text-sm text-slate-900 flex items-center gap-2">
              <Sliders className="w-4 h-4 text-violet-600" />
              <span>Chọn câu hỏi cho đề</span>
            </h3>
            <span className="px-2.5 py-1 rounded-full bg-slate-100 text-slate-800 font-mono text-xs font-semibold">
              Tổng: {totalMatrixQuestions} câu
            </span>
          </div>

          <div className="space-y-2.5">
            {matrixError && <p role="alert" className="text-red-700 text-sm">{matrixError}</p>}
            {!groups.length && <p className="text-sm text-slate-600">Nhập câu hỏi để lập ma trận đề thi.</p>}
            <div className="space-y-2 overflow-y-auto max-h-72 pr-1">
              {groups.map(({ key, topic, level, questions }) => (
                <label key={key} className="flex items-center justify-between gap-3 text-xs">
                  <span className="text-slate-700">{topic} · {level} <span className="text-slate-500">({questions.length} câu)</span></span>
                  <input type="number" min="0" max={Math.min(100, questions.length)} value={matrix[key] ?? 0}
                    onChange={e => setMatrix({ ...matrix, [key]: Number(e.target.value) })}
                    className="w-16 rounded-lg border border-slate-200 px-2 py-1" />
                </label>
              ))}
            </div>
          </div>

          <button
            type="button"
            disabled={busy || !groups.length}
            onClick={handleBuildExamFromMatrix}
            className="w-full inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-full bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold transition cursor-pointer"
          >
            <span>Chọn {totalMatrixQuestions} câu và tiếp tục tạo mã</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>

        {isDemo ? <div className="lg:col-span-6 bg-white rounded-2xl p-6 border border-slate-200/80 shadow-2xs space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="font-bold text-sm text-slate-900">
              Tạo câu hỏi &amp; Đối chứng đáp án
            </h3>
            <button
              type="button"
              onClick={() => setParamQ(generateParameterizedQuestion(paramQ.paramN + 1))}
              disabled={paramQ.paramN >= 12}
              className="px-3 py-1 rounded-full bg-slate-50 hover:bg-slate-100 disabled:opacity-50 disabled:cursor-not-allowed text-slate-700 border border-slate-200 text-xs font-medium cursor-pointer transition"
            >
              {paramQ.paramN >= 12 ? 'Đã đến giới hạn n = 12' : `Đổi số liệu (n = ${paramQ.paramN})`}
            </button>
          </div>

          <p className="text-xs text-slate-700 bg-slate-50 p-3.5 rounded-xl border border-slate-200/70 leading-relaxed">
            {paramQ.statement}
          </p>

          <div className="grid grid-cols-2 gap-2 text-xs">
            {paramQ.distractors.map((d, idx) => (
              <div
                key={idx}
                className={`p-2.5 rounded-xl border ${
                  idx === 0
                    ? 'bg-teal-50/80 border-teal-300 text-teal-950'
                    : 'bg-white border-slate-200/80 text-slate-600'
                }`}
              >
                <div className="font-mono font-semibold">
                  {['A', 'B', 'C', 'D'][idx]}. {d.label}
                </div>
                <div className="text-[10px] mt-0.5 text-slate-500">{d.note}</div>
              </div>
            ))}
          </div>

          <div className="flex items-center justify-between text-[11px] pt-1 text-teal-700 font-medium">
            <span className="flex items-center gap-1">
              <CheckCircle2 className="w-3.5 h-3.5" />
              Cách giải 1: {paramQ.mainResult} | Cách giải 2 (đối chứng): {paramQ.verifyResult}
            </span>
            <span>Trùng khớp</span>
          </div>
        </div> : (
          <section className="lg:col-span-6 bg-white rounded-2xl p-6 border border-slate-200 space-y-3">
            <h3 className="text-sm font-bold">Sinh câu hỏi tham số</h3>
            <div className="flex flex-wrap gap-3 text-xs">
              <label className="grid gap-1">Số câu
                <input type="number" min="1" max="50" value={sampleCount}
                  onChange={e => setSampleCount(Number(e.target.value))} className="rounded-lg border border-slate-200 p-2" />
              </label>
              <label className="grid gap-1">Mã tạo mẫu (giữ nguyên để tạo lại cùng bộ câu)
                <input type="number" value={sampleSeed} onChange={e => setSampleSeed(Number(e.target.value))}
                  className="rounded-lg border border-slate-200 p-2" />
              </label>
            </div>
            <button type="button" disabled={busy || !Number.isInteger(sampleCount) || sampleCount < 1 || sampleCount > 50}
              onClick={handleGenerateParameterized} className="rounded-full bg-violet-700 px-4 py-2 text-xs font-semibold text-white disabled:opacity-50">
              Sinh và lưu câu hỏi
            </button>
          </section>
        )}
      </div>

      <div className="bg-white rounded-2xl p-4 border border-slate-200/80 shadow-2xs grid grid-cols-1 md:grid-cols-5 gap-3">
        <div className="relative md:col-span-2">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-2.5" />
          <input
            type="text"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setPage(1);
            }}
            placeholder="Tìm mã câu hoặc nội dung câu hỏi..."
            className="w-full pl-10 pr-4 py-2 rounded-xl bg-slate-50 border border-slate-200 text-xs focus:bg-white focus:border-violet-500 focus:outline-none"
          />
        </div>

        <select
          value={topicFilter}
          onChange={(e) => {
            setTopicFilter(e.target.value);
            setPage(1);
          }}
          className="px-3.5 py-2 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-700"
        >
          {topicsList.map((tp) => (
            <option key={tp} value={tp}>
              {tp === 'Tất cả' ? 'Tất cả môn / chủ đề' : tp}
            </option>
          ))}
        </select>

        <select
          value={levelFilter}
          onChange={(e) => {
            setLevelFilter(e.target.value);
            setPage(1);
          }}
          className="px-3.5 py-2 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-700"
        >
          <option value="Tất cả">Tất cả mức độ</option>
          {[...new Set(groups.map(cell => cell.level))].map(level => (
            <option key={level} value={level}>{level}</option>
          ))}
        </select>

{isDemo && <button
          type="button"
          onClick={() => setQuestions?.(generateQuestionBank(Math.max(3000, safeQuestions.length)))}
          className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-violet-50 hover:bg-violet-100 text-violet-800 border border-violet-200 text-xs font-semibold cursor-pointer transition"
        >
          <PlusCircle className="w-4 h-4 text-violet-600" />
          <span>Nạp đủ 3.000 câu (N1)</span>
        </button>}
      </div>

      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-2xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200/80 text-slate-600 text-xs font-semibold">
                <th className="py-3 px-5">Mã câu</th>
                <th className="py-3 px-4">Môn / Chủ đề</th>
                <th className="py-3 px-4">Mức độ</th>
                <th className="py-3 px-4">Nội dung câu hỏi</th>
                <th className="py-3 px-4 text-center">Đáp án</th>
                <th className="py-3 px-5 text-right">Chỉ số đo lường (a, b)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs">
              {paged.map((q) => (
                <tr key={q.id} className="hover:bg-slate-50/80 transition">
                  <td className="py-2.5 px-5 font-mono font-semibold text-slate-900">{q.id}</td>
                  <td className="py-2.5 px-4 font-medium text-violet-700">{q.topic}</td>
                  <td className="py-2.5 px-4">
                    <span className="px-2 py-0.5 rounded-full text-[11px] bg-slate-100 text-slate-700">
                      {q.level}
                    </span>
                  </td>
                  <td className="py-2.5 px-4 text-slate-700 max-w-md truncate">{q.content}</td>
                  <td className="py-2.5 px-4 text-center">
                    <span className="inline-flex items-center justify-center px-2 py-0.5 rounded-md bg-teal-50 text-teal-800 border border-teal-200 font-mono font-semibold text-[11px] max-w-[120px] truncate">
                      {q.mode === 'essay' ? 'Tự luận' : q.answer}
                    </span>
                  </td>
                  <td className="py-2.5 px-5 text-right font-mono text-slate-500">
                    a={q.aParam ?? q.a_param ?? 1.0} | b={q.bParam ?? q.b_param ?? 0.0}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="px-6 py-3 bg-slate-50/70 border-t border-slate-200/70 flex items-center justify-between text-xs text-slate-600">
          <div className="flex items-center gap-1.5">
            <Database className="w-4 h-4 text-violet-600" />
            <span>
              Hiển thị {paged.length} / {filtered.length.toLocaleString()} câu hỏi
            </span>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={page <= 1}
              onClick={() => setPage((p) => p - 1)}
              className="px-3 py-1 rounded-lg bg-white border border-slate-200 disabled:opacity-40 cursor-pointer"
            >
              Trước
            </button>
            <span className="font-mono">
              Trang {page} / {totalPages}
            </span>
            <button
              type="button"
              disabled={page >= totalPages}
              onClick={() => setPage((p) => p + 1)}
              className="px-3 py-1 rounded-lg bg-white border border-slate-200 disabled:opacity-40 cursor-pointer"
            >
              Sau
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
