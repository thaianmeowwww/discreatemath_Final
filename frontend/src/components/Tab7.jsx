import { makeReviewDemo } from '../core/reviewDemo.js';
import React, { useMemo, useState } from 'react';
import { Play, ShieldCheck } from 'lucide-react';
import { analyzeWollackCollusion } from '../services/api';

export default function Tab7({ isDemo = false, seatingData = {}, irtData = {} }) {
  const [alpha, setAlpha] = useState(0.01);
  const [correction, setCorrection] = useState('bonferroni');
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const input = useMemo(() => {
    if (isDemo) return makeReviewDemo(seatingData?.roster || []);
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
  }, [isDemo, seatingData, irtData]);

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
      }, isDemo);
      setResult({ input, alpha, correction, analysis });
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const field = 'mt-1 block w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm text-slate-900';
  return (
    <section className="mx-auto max-w-7xl space-y-4 text-slate-800">
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className="flex flex-wrap items-center gap-3">
          <ShieldCheck className="text-violet-600" size={30}/>
          <h3 className="text-xl font-bold">Rà soát độ trùng đáp án</h3>
          <span className="rounded-full bg-violet-50 px-3 py-1 text-xs font-semibold text-violet-800">Wollack · IRT 2PL</span>
        </div>
        <p className="mt-2 text-sm text-slate-600">So sánh các cặp ghế có khoảng cách Chebyshev ≤ 2. Mức trùng kỳ vọng được tính theo giả thiết hai thí sinh làm bài độc lập.</p>
        {isDemo && <p className="mt-3 rounded-lg bg-sky-50 px-4 py-2 text-sm text-sky-900"><strong>Mô phỏng riêng</strong> · 20 câu A–D trên sơ đồ hiện tại. Hai phiếu mẫu được tạo giống nhau để minh họa khi có ghế gần nhau.</p>}
        <div className="mt-4 grid items-end gap-4 sm:grid-cols-3">
          <label className="text-sm font-medium">Mức ý nghĩa α
            <select className={field} value={alpha} onChange={e=>setAlpha(Number(e.target.value))}>
              <option value={.01}>1%</option><option value={.05}>5%</option>
            </select>
          </label>
          <label className="text-sm font-medium">Hiệu chỉnh đa kiểm định
            <select className={field} value={correction} onChange={e=>setCorrection(e.target.value)}>
              <option value="bonferroni">Bonferroni</option><option value="bh">Benjamini–Hochberg</option>
            </select>
          </label>
          <button type="button" disabled={!input || loading} onClick={runAnalysis}
            className="flex items-center justify-center gap-2 rounded-xl bg-violet-600 px-4 py-3 text-sm font-semibold text-white hover:bg-violet-700 disabled:opacity-50">
            <Play size={16}/>{loading ? 'Đang phân tích…' : 'Chạy phân tích'}
          </button>
        </div>
      </div>
      {!input && <p className="rounded-xl bg-amber-50 p-4 text-amber-900">{isDemo ? 'Cần ít nhất hai ghế có thí sinh.' : 'Cần ít nhất hai thí sinh đã xếp chỗ với phiếu A–D đầy đủ, khóa đáp án và tham số IRT. Chỉ có tổng điểm hoặc dữ liệu đúng/sai thì chưa thể so sánh.'}</p>}
      {error && <p role="alert" className="text-red-700">{error}</p>}
      {input && <div aria-live="polite" className="grid grid-cols-3 gap-3">
        {['Phiếu hợp lệ','Cặp ghế đã xét','Cặp cần rà soát'].map((label,i)=>
          <div key={label} className="rounded-xl border border-slate-200 bg-white px-4 py-3">
            <div className="text-sm text-slate-600">{label}</div>
            <b className={['text-slate-900','text-violet-700','text-amber-700'][i]+' text-2xl tabular-nums'}>{[input.students.length,analysis?.tested_edges,analysis?.flagged.length][i] ?? '—'}</b>
          </div>)}
      </div>}
      {analysis && <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <h4 className="mb-3 font-semibold">Kết quả sau hiệu chỉnh · α = {alpha*100}% {analysis.offline && ' · Tính tại trình duyệt'}</h4>
        {!analysis.tested_edges ? <p>Không có cặp ghế trong phạm vi đã chọn.</p> : !analysis.flagged.length ?
          <p>Không có cặp nào vượt ngưỡng cảnh báo.</p> :
          <div className="overflow-x-auto"><table className="w-full whitespace-nowrap text-left text-sm tabular-nums">
            <thead className="bg-slate-50 text-slate-600"><tr>{['Cặp phiếu','Khoảng cách ghế','Trùng thực tế','Kỳ vọng','Chỉ số ω','p hiệu chỉnh'].map(h=><th key={h} className="p-3">{h}</th>)}</tr></thead>
            <tbody>{analysis.flagged.map(a=><tr key={a.student_1+'-'+a.student_2} className="border-b border-slate-100">
              <td className="p-3 font-semibold">{a.student_1} · {a.student_2}</td>
              <td className="p-3">{a.chebyshev_dist}</td><td className="p-3 font-semibold text-violet-700">{a.matches} / {input.items.length}</td>
              <td className="p-3">{a.expected_matches.toFixed(2)}</td><td className="p-3">{a.omega.toFixed(2)}</td>
              <td className="p-3 text-amber-800">{a.p_adjusted.toExponential(2)}</td>
            </tr>)}</tbody>
          </table></div>}
        <p className="mt-3 text-sm text-slate-600">Cờ thống kê chỉ hỗ trợ rà soát. Cần đối chiếu phiếu gốc, mã đề và chỗ ngồi trước khi kết luận.</p>
      </div>}
    </section>
  );
}
