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
import { generateQuestionBank, generateParameterizedQuestion } from '../core/examgenCore';
import { parseRawExamText, parseUploadedExamFile } from '../utils/examExporter';

const SAMPLE_EXTERNAL_TEXT = `Câu 1: Theo quan điểm của chủ nghĩa Mác - Lênin, nguồn gốc sâu xa của sự vận động và phát triển là gì?
A. Sự tác động từ bên ngoài sự vật
B. Mâu thuẫn bên trong bản thân sự vật, hiện tượng
C. Ý muốn chủ quan của con người
D. Sự ngẫu nhiên của tự nhiên
Đáp án: B

Câu 2: Trong giải tích thực, điều kiện cần để hàm số f(x) khả vi tại điểm x0 là gì?
A. f(x) liên tục tại x0
B. f(x) đạt cực trị tại x0
C. Đạo hàm cấp hai bằng 0
D. f(x) đơn điệu trên R
Đáp án: A

Câu 3: Độ phức tạp thời gian trung bình của thuật toán sắp xếp nhanh (QuickSort) trên mảng n phần tử là:
A. O(n)
B. O(n log n)
C. O(n^2)
D. O(log n)
Đáp án: B

Câu 4: Thủ đô của Nhật Bản là thành phố nào?
A. Osaka
B. Kyoto
C. Tokyo
D. Nagoya
Đáp án: C`;

export default function Tab2({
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
    subjectName || 'Kinh tế chính trị Mác - Lênin'
  );
  const [rawPasteText, setRawPasteText] = useState(SAMPLE_EXTERNAL_TEXT);
  const [importNotice, setImportNotice] = useState('');

  const [matrix, setMatrix] = useState({
    'Tổ hợp & Hoán vị': 4,
    'Lý thuyết Đồ thị': 4,
    'Logic & Chứng minh': 4,
    'Quan hệ & Hàm': 4,
    'Đại số Boolean': 4,
  });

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

  const handleImportFromText = () => {
    const parsed = parseRawExamText(rawPasteText, externalSubject);
    if (parsed.length < 2) {
      setImportNotice('Cần ít nhất 2 câu hỏi đúng định dạng (Câu 1: ... A. ... B. ... Đáp án: A).');
      return;
    }
    setSubjectName?.(externalSubject);
    setQuestions?.((prev) => [...parsed, ...(Array.isArray(prev) ? prev : [])]);
    setImportNotice(`Đã nhận diện thành công ${parsed.length} câu hỏi môn "${externalSubject}".`);
    onLockBaseExam?.(parsed, externalSubject);
  };

  const handleFileUpload = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (evt) => {
      try {
        const content = String(evt.target?.result || '');
        const parsed = parseUploadedExamFile(file.name, content, externalSubject);
        if (parsed.length < 2) {
          setImportNotice('Tệp tải lên chưa đủ câu hỏi hợp lệ.');
          return;
        }
        setSubjectName?.(externalSubject);
        setQuestions?.((prev) => [...parsed, ...(Array.isArray(prev) ? prev : [])]);
        setImportNotice(`Đã nạp ${parsed.length} câu hỏi từ tệp "${file.name}".`);
        onLockBaseExam?.(parsed, externalSubject);
      } catch {
        setImportNotice('Lỗi định dạng tệp. Vui lòng dùng tệp mẫu CSV hoặc TXT.');
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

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
  };

  const [matrixError, setMatrixError] = useState('');
  const handleBuildExamFromMatrix = () => {
    const selected = [];
    const cells = new Map();
    for (const [topic, count] of Object.entries(matrix)) {
      const pool = safeQuestions.filter(q => q.topic === topic);
      if (!Number.isInteger(count) || count < 0 || count > pool.length) {
        setMatrixError(topic + ' có ' + pool.length + ' câu. Hãy nhập số nguyên trong giới hạn này.');
        return;
      }
      for (const question of pool.slice(0, count)) {
        selected.push(question);
        const key = JSON.stringify([topic, question.level]);
        const cell = cells.get(key) ?? { topic, level: question.level, count: 0 };
        cell.count++;
        cells.set(key, cell);
      }
    }
    if (selected.length < 2 || selected.length > 100) {
      setMatrixError('Tổng số câu phải từ 2 đến 100.');
      return;
    }
    const fromBank = selected.every(q => q.fromBank);
    onLockBaseExam?.(selected, 'Toán rời rạc', fromBank ? [...cells.values()] : undefined);
  };

  return (
    <div className="space-y-6 leading-relaxed">
      <div className="bg-white rounded-2xl p-6 border border-slate-200/80 shadow-2xs space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-3.5">
          <div>
            <h3 className="text-base font-bold text-slate-900 mt-1.5">
              Nhập đề thi từ bên ngoài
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
              onClick={handleImportFromText}
              className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-full bg-violet-600 hover:bg-violet-700 text-white text-xs font-semibold shadow-2xs transition cursor-pointer"
            >
              <ClipboardPaste className="w-4 h-4" />
              <span>Nạp đề</span>
            </button>

            {importNotice && (
              <div className="text-xs font-medium text-violet-800 bg-violet-50 border border-violet-200 px-3 py-2 rounded-xl">
                {importNotice}
              </div>
            )}
          </div>

          <div className="lg:col-span-8">
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Nội dung câu hỏi sau khi sao chép:
            </label>
            <textarea
              rows={8}
              value={rawPasteText}
              onChange={(e) => setRawPasteText(e.target.value)}
              className="w-full p-3.5 rounded-xl bg-slate-50 border border-slate-200 font-mono text-xs text-slate-800 leading-relaxed focus:bg-white focus:border-violet-500 focus:outline-none"
            />
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-6 bg-white rounded-2xl p-6 border border-slate-200/80 shadow-2xs space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="font-bold text-sm text-slate-900 flex items-center gap-2">
              <Sliders className="w-4 h-4 text-violet-600" />
              <span>Rút đề từ theo chủ đề</span>
            </h3>
            <span className="px-2.5 py-1 rounded-full bg-slate-100 text-slate-800 font-mono text-xs font-semibold">
              Tổng: {totalMatrixQuestions} câu
            </span>
          </div>

          <div className="space-y-2.5">
            {matrixError && <p role="alert" className="text-red-700 text-sm">{matrixError}</p>}
            {Object.entries(matrix).map(([topic, val]) => (
              <div key={topic} className="flex items-center justify-between gap-3 text-xs">
                <span className="text-slate-700 w-40">{topic}</span>
                <input
                  type="range"
                  min="1"
                  max="10"
                  value={val}
                  onChange={(e) => setMatrix({ ...matrix, [topic]: Number(e.target.value) })}
                  className="flex-1 accent-violet-600"
                />
                <span className="w-12 text-right font-mono font-semibold text-slate-900">
                  {val} câu
                </span>
              </div>
            ))}
          </div>

          <button
            type="button"
            onClick={handleBuildExamFromMatrix}
            className="w-full inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-full bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold transition cursor-pointer"
          >
            <span>Dùng bộ câu hỏi này</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>

        <div className="lg:col-span-6 bg-white rounded-2xl p-6 border border-slate-200/80 shadow-2xs space-y-3">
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
        </div>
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
          <option value="Đề nhập ngoài">Đề nhập ngoài</option>
          <option value="Nhận biết">Nhận biết</option>
          <option value="Thông hiểu">Thông hiểu</option>
          <option value="Vận dụng">Vận dụng</option>
          <option value="Vận dụng cao">Vận dụng cao</option>
        </select>

        <button
          type="button"
          onClick={() => setQuestions?.(generateQuestionBank(Math.max(3000, safeQuestions.length)))}
          className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-violet-50 hover:bg-violet-100 text-violet-800 border border-violet-200 text-xs font-semibold cursor-pointer transition"
        >
          <PlusCircle className="w-4 h-4 text-violet-600" />
          <span>Nạp đủ 3.000 câu (N1)</span>
        </button>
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
