// src/components/Tab8.jsx
import React, { useState, useMemo, useCallback } from 'react';
import { CheckCircle2, FileCode2, Award, RefreshCw } from 'lucide-react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid,
} from 'recharts';
import { permutationCodeBounds } from '../core/assessmentCore';
import { runParallelAssemblyDemo, runPermutationUniformityExperiment } from '../services/api';

const LEAN4_CODE = `theorem singleton_prefix_injective {q d : Nat} (hd : d ≤ q) (hd1 : 1 ≤ d)
    (C : List (Perm q))
    (hdist : ∀ π ∈ C, ∀ σ ∈ C, π ≠ σ → d ≤ hammingDist π σ) :
    ∀ π ∈ C, ∀ σ ∈ C, prefixList π (q - d + 1) = prefixList σ (q - d + 1) → π = σ := by
  intro π hπ σ hσ hpref
  by_cases hne : π = σ
  · exact hne
  · exfalso
    have hge := hdist π hπ σ hσ hne
    have hagree := prefixList_eq_implies_agree π σ (q - d + 1) (by omega) hpref
    have hlt := hammingDist_lt_of_prefix_agree hd hd1 π σ hagree
    omega`;

export default function Tab8() {
  const [chiRes, setChiRes] = useState(null);
  const [chiLoading, setChiLoading] = useState(false);
  const [chiError, setChiError] = useState('');
  const boundsTable = useMemo(() => permutationCodeBounds(12), []);
  const [milpResult, setMilpResult] = useState(null);
  const [milpLoading, setMilpLoading] = useState(false);
  const [milpError, setMilpError] = useState('');
  const runUniformityExperiment = useCallback(async () => {
    setChiLoading(true);
    setChiError('');
    setChiRes(null);
    try {
      setChiRes(await runPermutationUniformityExperiment({ samples: 9000 }));
    } catch (err) {
      setChiError(err.message);
    } finally {
      setChiLoading(false);
    }
  }, []);
  const handleRunMilp = async () => {
    setMilpLoading(true);
    setMilpResult(null);
    setMilpError('');
    try {
      setMilpResult(await runParallelAssemblyDemo());
    } catch (err) {
      setMilpError(err.message);
    } finally {
      setMilpLoading(false);
    }
  };

  return (
    <div className="space-y-5 leading-relaxed">
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-2xs">
          <div className="text-xs font-semibold text-violet-700">
            Xáo câu để không câu nào đứng nguyên chỗ
          </div>
          <div className="font-mono text-sm sm:text-base font-semibold text-slate-900 mt-1">
            D_q = (q - 1)(D_&#123;q-1&#125; + D_&#123;q-2&#125;)
          </div>
          <p className="text-xs text-slate-500 mt-1.5 leading-relaxed">
            D₍q₎ đếm số cách xáo q câu mà mọi câu đều đổi chỗ. Ví dụ, với hai câu chỉ có một cách: đổi chỗ cho nhau.
          </p>
        </div>

        <div className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-2xs">
          <div className="text-xs font-semibold text-teal-700">
            Đếm số mã cần cho các ghế gần nhau
          </div>
          <div className="font-mono text-sm sm:text-base font-semibold text-slate-900 mt-1">
            χ(G_r) = (r + 1)²
          </div>
          <p className="text-xs text-slate-500 mt-1.5 leading-relaxed">
            Với lưới đầy đủ có ít nhất r + 1 hàng và cột, cần (r + 1)² mã. Ví dụ, nếu r = 1 thì bốn ghế trong một khối 2 × 2 phải dùng bốn mã khác nhau.
          </p>
        </div>

        <div className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-2xs">
          <div className="text-xs font-semibold text-violet-700">
            Giới hạn số lượng mã đề
          </div>
          <div className="font-mono text-sm sm:text-base font-semibold text-slate-900 mt-1">
            GV(q,d) ≤ A(q,d) ≤ q! / (d - 1)!
          </div>
          <p className="text-xs text-slate-500 mt-1.5 leading-relaxed">
            Với q câu, nếu hai mã bất kỳ phải khác ít nhất d vị trí, GV cho biết chắc chắn có thể tạo ít nhất bao nhiêu mã. Singleton cho biết số mã không thể vượt quá mức nào.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-6 bg-white rounded-2xl p-6 border border-slate-200/80 shadow-2xs space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <span className="text-xs font-semibold text-violet-700">Kiểm định thống kê</span>
              <h3 className="font-bold text-sm text-slate-900">
                Kiểm tra các cách xáo câu có xuất hiện đều nhau không
              </h3>
            </div>
            <button
              type="button"
              onClick={runUniformityExperiment}
              disabled={chiLoading}
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-violet-50 hover:bg-violet-100 text-violet-800 border border-violet-200 text-xs font-semibold cursor-pointer"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${chiLoading ? 'animate-spin' : ''}`} />
              <span>{chiLoading ? 'Đang lấy mẫu…' : 'Chạy kiểm định'}</span>
            </button>
          </div>

          {chiError && <p role="alert" className="text-xs text-red-700">{chiError}</p>}

          <p className="text-xs text-slate-600">Chạy 9.000 lần bằng thuật toán MPP. Mỗi câu phải chuyển sang vị trí mới. Giá trị p càng nhỏ thì số lần xuất hiện quan sát được càng khó giải thích nếu mọi cách xáo có cơ hội như nhau.</p>
          <div className="grid grid-cols-3 gap-2 text-center text-xs bg-slate-50 p-3 rounded-xl border border-slate-200/70">
            <div>
              <div className="text-slate-500">Chi-bình phương</div>
              <div className="font-mono font-semibold text-sm text-slate-900">{chiRes ? chiRes.chi_square.toFixed(3) : '—'}</div>
            </div>
            <div>
              <div className="text-slate-500">Bậc tự do</div>
              <div className="font-mono font-semibold text-sm text-slate-900">{chiRes?.degrees_of_freedom ?? '—'}</div>
            </div>
            <div>
              <div className="text-slate-500">Giá trị p</div>
              <div className="font-mono font-semibold text-teal-700 text-sm">
                {chiRes ? chiRes.p_value.toFixed(4) : '—'}
              </div>
            </div>
          </div>
          {chiRes && <p className="text-[11px] text-slate-500">
            {chiRes.p_value > 0.05
              ? 'Chưa bác bỏ giả thuyết phân bố đều ở mức 5%; kết quả này không chứng minh tính đều.'
              : 'Có bằng chứng mẫu lệch khỏi phân bố đều ở mức 5%; cần điều tra bộ sinh.'}
            {' '}Nguồn: {chiRes.source === 'browser' ? 'MPP chạy trong trình duyệt' : 'MPP chạy trên máy chủ'}. Mã để lặp lại phép thử: <span className="font-mono">{chiRes.seed}</span>. Nếu các cách xáo có cơ hội bằng nhau, số lần trung bình cho mỗi cách là {chiRes.samples / chiRes.states}.
          </p>}

          {chiRes && <div className="h-48">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chiRes.counts}>
                <CartesianGrid strokeDasharray="3 3" stroke="#F1F5F9" />
                <XAxis dataKey="permutation" tick={{ fontSize: 10 }} />
                <YAxis tick={{ fontSize: 10 }} />
                <Tooltip />
                <Bar dataKey="observed" name="Số lần xuất hiện" fill="#7C3AED" radius={[5, 5, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>}
        </div>

        <div className="lg:col-span-6 bg-white rounded-2xl p-6 border border-slate-200/80 shadow-2xs space-y-3">
          <div>
            <span className="text-xs font-semibold text-teal-700">Bảng tra cứu lý thuyết</span>
            <h3 className="font-bold text-sm text-slate-900">
              Có thể tạo bao nhiêu mã đề khác nhau?
            </h3>
          </div>

          <div className="max-h-64 overflow-y-auto rounded-xl border border-slate-200/80">
            <table className="w-full text-center text-xs border-collapse">
              <thead className="bg-slate-50 text-slate-600 font-semibold sticky top-0">
                <tr>
                  <th className="py-2 px-3">Số câu (q)</th>
                  <th className="py-2 px-3">Số vị trí khác nhau tối thiểu (d)</th>
                  <th className="py-2 px-3">Bảo đảm có ít nhất</th>
                  <th className="py-2 px-3">Không thể vượt quá</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 font-mono">
                {boundsTable.map((row, idx) => (
                  <tr key={idx} className="hover:bg-slate-50">
                    <td className="py-1.5 px-3 font-semibold text-slate-900">{row.q}</td>
                    <td className="py-1.5 px-3">{row.d}</td>
                    <td className="py-1.5 px-3 text-slate-500">{row.gvLower.toLocaleString()}</td>
                    <td className="py-1.5 px-3 text-slate-600">
                      {row.singletonUpper.toLocaleString()}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>


      <div className="bg-white rounded-2xl p-6 border border-slate-200/80 shadow-2xs space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <span className="text-xs font-semibold text-teal-700">Hướng mở rộng</span>
            <h3 className="font-bold text-sm text-slate-900">
              Tạo hai đề tương đương (MILP)
            </h3>
            <p className="text-xs text-slate-500">
              Hai đề dùng các câu khác nhau nhưng có cùng số câu theo từng nhóm. Bộ giải HiGHS dùng quy hoạch tuyến tính nguyên hỗn hợp (MILP) để hai đề đo năng lực gần giống nhau ở năm mức thử.
            </p>
          </div>
          <button
            type="button"
            onClick={handleRunMilp}
            disabled={milpLoading}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-violet-600 hover:bg-violet-700 text-white text-xs font-semibold cursor-pointer disabled:opacity-50"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${milpLoading ? 'animate-spin' : ''}`} />
            <span>{milpLoading ? 'Đang lắp ráp…' : 'Tạo 2 đề tương đương'}</span>
          </button>
        </div>

        {milpError && <p role="alert" className="text-red-700">{milpError}</p>}
        {milpResult?.source === 'browser' && (
          <p role="status" className="text-sm text-amber-900">Chưa kết nối được máy chủ. Trình duyệt đã thử đủ 216 cách chia 12 câu mẫu. Khi máy chủ hoạt động, bấm chạy lại để dùng bộ giải HiGHS với ngân hàng câu hỏi trên máy chủ.</p>
        )}
        {milpResult && (
          <div className="grid grid-cols-1 md:grid-cols-4 gap-3 text-xs">
            <div className="p-3 rounded-xl bg-slate-50 border border-slate-200/80">
              <div className="text-slate-500">Bộ giải</div>
              <div className="font-semibold text-slate-900 mt-0.5">{milpResult.solver}</div>
            </div>
            <div className="p-3 rounded-xl bg-slate-50 border border-slate-200/80">
              <div className="text-slate-500">Khoảng chứa mức sai lệch nhỏ nhất</div>
              <div className="font-mono font-semibold text-violet-700 mt-0.5">
                {milpResult.lower_bound?.toFixed(6)} / {milpResult.upper_bound?.toFixed(6)}
              </div>
            </div>
            <div className="p-3 rounded-xl bg-slate-50 border border-slate-200/80">
              <div className="text-slate-500">Phần chênh so với mức tốt nhất có thể (MIP gap)</div>
              <div className="font-mono font-semibold text-teal-700 mt-0.5">
                {milpResult.mip_gap ?? '—'}
              </div>
            </div>
            <div className="p-3 rounded-xl bg-slate-50 border border-slate-200/80">
              <div className="text-slate-500">Đề 1 và Đề 2 (không trùng câu)</div>
              <div className="font-mono font-semibold text-slate-900 mt-0.5">
                {milpResult.forms?.[0]?.length || 0} câu / {milpResult.forms?.[1]?.length || 0} câu
              </div>
            </div>
          </div>
        )}
        {milpResult && (
          <ul className="space-y-1 text-xs text-slate-700">
            {milpResult.forms.map((form, index) => (
              <li key={index}><strong>Đề {index + 1}</strong> · {form.join(', ')}</li>
            ))}
          </ul>
        )}
      </div>

      <div className="bg-white rounded-2xl p-6 border border-slate-200/80 shadow-2xs space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <FileCode2 className="w-5 h-5 text-violet-600" />
            <h3 className="font-bold text-sm text-slate-900">
              Mã nguồn chứng minh định lý bằng Lean 4
            </h3>
          </div>

          <div className="flex items-center gap-2">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-teal-50 text-teal-700 border border-teal-200 text-xs font-medium">
              <CheckCircle2 className="w-3.5 h-3.5" /> CI có bước `lake build`
            </span>
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-slate-100 text-slate-700 text-xs font-medium">
              <Award className="w-3.5 h-3.5 text-violet-600" /> Kiểm chứng giới hạn Singleton bằng Lean
            </span>
          </div>
        </div>

        <pre className="p-4 rounded-xl bg-slate-50 border border-slate-200/80 text-slate-800 font-mono text-xs overflow-x-auto leading-relaxed">
          {LEAN4_CODE}
        </pre>
        <p className="text-[11px] text-slate-500">Đoạn trích từ `lean_proofs/PermutationCode.lean`; các định nghĩa và bổ đề phụ trợ nằm phía trên định lý.</p>
      </div>
    </div>
  );
}
