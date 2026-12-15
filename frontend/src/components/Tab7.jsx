import React, { useMemo, useState } from 'react';
import { AlertCircle, CheckCircle2, Play, ShieldCheck } from 'lucide-react';
import { analyzeWollackCollusion } from '../services/api';

export default function Tab7({ seatingData = {}, irtData = {} }) {
  const [alpha, setAlpha] = useState(0.01);
  const [correction, setCorrection] = useState('bonferroni');
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const input = useMemo(() => {
    const items = (irtData?.irt?.items || [])
      .map(({ a, b }) => [Number(a), Number(b)])
      .filter(([a, b]) => Number.isFinite(a) && a > 0 && Number.isFinite(b));
    const byId = new Map((irtData?.students || []).map(student => [String(student.studentId), student]));
    const students = (seatingData?.roster || []).flatMap(seat => {
      const student = byId.get(String(seat.studentId));
      if (!student || !Array.isArray(student.answers) || !Array.isArray(student.key) ||
          student.answers.length !== items.length || student.key.length !== items.length ||
          !Number.isFinite(Number(student.theta)) || student.answers.some(answer => !answer)) return [];
      return [{
        id: String(student.studentId), r: Number(seat.r), c: Number(seat.c),
        theta: Number(student.theta), answers: student.answers, key: student.key,
      }];
    }).filter(student => Number.isInteger(student.r) && Number.isInteger(student.c));
    return items.length && students.length >= 2 ? { items, students } : null;
  }, [seatingData, irtData]);

  const analysis = result && result.input === input && result.alpha === alpha && result.correction === correction
    ? result.analysis : null;

  const runAnalysis = async () => {
    if (!input) return;
    setLoading(true);
    setError('');
    setResult(null);
    try {
      const analysis = await analyzeWollackCollusion({
        ...input, alpha, correction, max_chebyshev_dist: 2,
      });
      setResult({ input, alpha, correction, analysis });
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-5 leading-relaxed">
      <div className="bg-white rounded-2xl p-6 border border-slate-200/80 shadow-2xs flex flex-wrap items-center justify-between gap-4">
        <div>
          <span className="px-2.5 py-0.5 rounded-full bg-violet-50 text-violet-700 border border-violet-200/80 text-xs font-medium">
            Phương pháp kiểm tra trùng đáp án của Wollack
          </span>
          <h3 className="text-base font-bold text-slate-900 mt-1.5">
            Rà soát các cặp ngồi gần có đáp án trùng bất thường
          </h3>
          <p className="text-xs text-slate-500 mt-0.5 max-w-3xl">
            So sánh số đáp án trùng thực tế với số dự kiến trùng khi hai thí sinh làm bài độc lập.
            Cờ cảnh báo chỉ dùng để rà soát, không phải kết luận vi phạm.
          </p>
          <p className="text-[11px] text-slate-500 mt-1 max-w-3xl">
            Bonferroni giúp hạn chế khả năng có bất kỳ cảnh báo nhầm nào. Benjamini–Hochberg kiểm soát tỷ lệ cảnh báo nhầm trong các cặp bị gắn cờ khi các giả định của phương pháp được đáp ứng.
          </p>
        </div>

        <div className="flex flex-wrap items-end gap-2">
          <label className="text-xs text-slate-600">
            Ngưỡng để gắn cờ (α)
            <select value={alpha} onChange={e => setAlpha(Number(e.target.value))}
              className="block mt-1 px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-slate-800">
              <option value={0.01}>1% (chặt hơn)</option>
              <option value={0.05}>5%</option>
            </select>
          </label>
          <label className="text-xs text-slate-600">
            Cách điều chỉnh khi kiểm tra nhiều cặp
            <select value={correction} onChange={e => setCorrection(e.target.value)}
              className="block mt-1 px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-slate-800">
              <option value="bonferroni">Bonferroni</option>
              <option value="bh">Benjamini–Hochberg</option>
            </select>
          </label>
          <button type="button" onClick={runAnalysis} disabled={!input || loading}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-violet-600 hover:bg-violet-700 text-white text-xs font-semibold disabled:opacity-50 disabled:cursor-not-allowed">
            <Play className="w-3.5 h-3.5" />
            {loading ? 'Đang phân tích…' : 'Chạy phân tích'}
          </button>
        </div>
      </div>

      {!input && <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
        Hãy nhập đáp án A–D cho từng câu của ít nhất hai bài làm và xếp chỗ. Hệ thống cũng cần đủ dữ liệu để ước lượng đặc điểm câu hỏi trước khi so sánh.
        Dữ liệu mô phỏng tổng điểm không đủ thông tin cho kiểm định này.
      </div>}
      {error && <p role="alert" className="text-sm text-red-700">{error}</p>}

      {analysis && <>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div className="bg-white rounded-xl p-4 border border-slate-200">
            <div className="text-xs text-slate-500">Cặp ghế được kiểm tra</div>
            <div className="text-xl font-bold font-mono text-slate-900">{analysis.tested_edges}</div>
          </div>
          <div className="bg-white rounded-xl p-4 border border-slate-200">
            <div className="text-xs text-slate-500">Cặp cần rà soát</div>
            <div className="text-xl font-bold font-mono text-amber-700">{analysis.flagged.length}</div>
          </div>
          <div className="bg-white rounded-xl p-4 border border-slate-200">
            <div className="text-xs text-slate-500">Phương pháp hiệu chỉnh</div>
            <div className="text-base font-semibold text-slate-900">
              {analysis.correction === 'bh' ? 'Benjamini–Hochberg' : 'Bonferroni'} · α={analysis.alpha}
            </div>
          </div>
        </div>

        <div className="bg-white rounded-2xl p-6 border border-slate-200/80 shadow-2xs space-y-3">
          <h4 className="font-bold text-sm text-slate-900 flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-violet-600" /> Cặp vượt ngưỡng sau hiệu chỉnh
          </h4>
          <div className="overflow-x-auto max-h-96 rounded-xl border border-slate-200/80">
            <table className="w-full text-xs text-left border-collapse">
              <thead className="bg-slate-50 text-slate-600 font-semibold sticky top-0">
                <tr>
                  <th className="py-2.5 px-3">Cặp thí sinh</th>
                  <th className="py-2.5 px-3">Khoảng cách ghế</th>
                  <th className="py-2.5 px-3">Chiều được chọn</th>
                  <th className="py-2.5 px-3">Mức trùng bất thường (ω)</th>
                  <th className="py-2.5 px-3">Giá trị p sau điều chỉnh</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {!analysis.flagged.length && <tr><td colSpan={5} className="p-4 text-slate-600">
                  <CheckCircle2 className="inline w-4 h-4 mr-1 text-teal-600" />
                  Không có cặp nào vượt ngưỡng trong lần phân tích này. Kết quả không chứng minh không có gian lận.
                </td></tr>}
                {analysis.flagged.map(pair => <tr key={`${pair.student_1}-${pair.student_2}`} className="bg-amber-50/60">
                  <td className="py-2.5 px-3 font-semibold">{pair.student_1} – {pair.student_2}</td>
                  <td className="py-2.5 px-3 font-mono">{pair.chebyshev_dist}</td>
                  <td className="py-2.5 px-3">{pair.direction === 'student_1_copier' ? `${pair.student_1} là người sao chép giả định` : `${pair.student_2} là người sao chép giả định`}</td>
                  <td className="py-2.5 px-3 font-mono">{pair.omega.toFixed(4)}</td>
                  <td className="py-2.5 px-3 font-mono">{pair.p_adjusted.toExponential(3)}</td>
                </tr>)}
              </tbody>
            </table>
          </div>
          <p className="text-[11px] text-slate-500 flex items-start gap-1.5">
            <AlertCircle className="w-3.5 h-3.5 mt-0.5 shrink-0" />
            Chỉ xét các cặp lệch tối đa 2 hàng và 2 cột. Giá trị p sau điều chỉnh càng nhỏ thì mức trùng càng khó giải thích bằng việc làm bài độc lập. Xác minh chỗ ngồi, dữ liệu câu hỏi và bài làm trước khi kết luận.
          </p>
        </div>
      </>}
    </div>
  );
}
