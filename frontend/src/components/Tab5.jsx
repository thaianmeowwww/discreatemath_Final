// src/components/Tab5.jsx
import React, { useMemo } from 'react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid,
  Legend,
} from 'recharts';
import { ShieldCheck, ArrowRight } from 'lucide-react';
import { compareSeatingStrategies } from '../core/assessmentCore';

export default function Tab5({
  rows = 4,
  cols = 6,
  broken = new Set(),
  radius = 1,
  numCodes = 6,
  seatingData,
  examData = {},
  onProceedIRT,
}) {
  const dMinStats = useMemo(() => {
    const matrix = examData?.hammingMatrix || [];
    if (matrix.length < 2) return { dMin: examData?.numQuestions || 0, avgD: examData?.numQuestions || 0 };
    const dists = [];
    for (let i = 0; i < matrix.length; i++) {
      for (let j = i + 1; j < matrix.length; j++) {
        dists.push(matrix[i][j]);
      }
    }
    if (dists.length === 0) return { dMin: 0, avgD: 0 };
    return {
      dMin: Math.min(...dists),
      avgD: (dists.reduce((a, b) => a + b, 0) / dists.length).toFixed(1),
    };
  }, [examData]);

  const comparison = useMemo(
    () =>
      compareSeatingStrategies(
        rows,
        cols,
        broken,
        numCodes, radius, seatingData
      ),
    [rows, cols, broken, radius, numCodes, seatingData]
  );

  if (comparison.error) return <p role="alert">{comparison.error}</p>;
  const { chartData, summary } = comparison;

  return (
    <div className="bg-white rounded-2xl p-6 border border-slate-200/80 shadow-2xs space-y-6 leading-relaxed">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-100 pb-4">
        <div>
          <span className="px-2.5 py-0.5 rounded-full bg-violet-50 text-violet-700 border border-violet-200/80 text-xs font-medium">
            Thực nghiệm đối chứng • Phòng {rows}×{cols} (r = {radius})
          </span>
          <h3 className="text-base font-bold text-slate-900 mt-1.5">
            So sánh cách xếp mã đề tự động với cách xếp thông thường
          </h3>
          <p className="text-xs text-slate-500 mt-0.5">
            Sơ đồ hiện tại có {summary.dsaturRes.activeCount} ghế. Hai mã đề bất kỳ khác nhau ở ít nhất {dMinStats.dMin} vị trí câu hỏi.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <div className="px-4 py-2.5 rounded-2xl bg-violet-50/80 border border-violet-200/80 text-right">
            <div className="text-[11px] text-violet-700 font-medium">Điểm phân bổ tham khảo</div>
            <div className="font-mono text-xl font-bold text-slate-900">
              {summary.egMetrics.safetyScore} / 100
            </div>
          </div>

          {onProceedIRT && (
            <button
              type="button"
              onClick={onProceedIRT}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-full bg-violet-600 hover:bg-violet-700 text-white text-xs font-semibold cursor-pointer"
            >
              <span>Phân tích kết quả</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-6 h-64">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={chartData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#F1F5F9" />
              <XAxis dataKey="metric" tick={{ fontSize: 11 }} />
              <YAxis tick={{ fontSize: 11 }} />
              <Tooltip />
              <Legend />
              <Bar dataKey="XepTuDong" name="Xếp tự động (DSATUR)" fill="#7C3AED" radius={[6, 6, 0, 0]} />
              <Bar dataKey="VongTron" name="Phát vòng tròn" fill="#14B8A6" radius={[6, 6, 0, 0]} />
              <Bar dataKey="NgauNhien" name="Phát ngẫu nhiên" fill="#94A3B8" radius={[6, 6, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>

        <div className="lg:col-span-6 overflow-x-auto rounded-xl border border-slate-200/80">
          <table className="w-full text-xs text-left border-collapse">
            <thead className="bg-slate-50 text-slate-600 font-semibold">
              <tr>
                <th className="py-2.5 px-3">Chỉ số đánh giá</th>
                <th className="py-2.5 px-3 text-violet-700">Xếp tự động</th>
                <th className="py-2.5 px-3">Vòng tròn</th>
                <th className="py-2.5 px-3">Ngẫu nhiên</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              <tr>
                <td className="py-2.5 px-3 font-medium text-slate-800">1. Tỷ lệ trùng kề cận</td>
                <td className="py-2.5 px-3 font-mono font-semibold text-teal-700">
                  {summary.egMetrics.acr}%
                </td>
                <td className="py-2.5 px-3 font-mono text-slate-600">{summary.rrMetrics.acr}%</td>
                <td className="py-2.5 px-3 font-mono text-slate-600">{summary.rndMetrics.acr}%</td>
              </tr>
              <tr>
                <td className="py-2.5 px-3 font-medium text-slate-800">
                  2. Phạm vi ghế gần nhau (theo hàng và cột)
                </td>
                <td className="py-2.5 px-3 font-medium text-teal-700">r = {radius} (Đạt chuẩn)</td>
                <td className="py-2.5 px-3 text-slate-500">Không cố định</td>
                <td className="py-2.5 px-3 text-slate-500">Không cố định</td>
              </tr>
              <tr>
                <td className="py-2.5 px-3 font-medium text-slate-800">
                  3. Độ lệch bản in
                </td>
                <td className="py-2.5 px-3 font-mono font-semibold text-slate-900">
                  {summary.egMetrics.skew} bản
                </td>
                <td className="py-2.5 px-3 font-mono text-slate-500">
                  {summary.rrMetrics.skew} bản
                </td>
                <td className="py-2.5 px-3 font-mono text-slate-500">
                  {summary.rndMetrics.skew} bản
                </td>
              </tr>
              <tr>
                <td className="py-2.5 px-3 font-medium text-slate-800">4. Số mã tối thiểu theo nhóm ghế đôi một kề nhau</td>
                <td className="py-2.5 px-3 font-mono font-semibold text-violet-700">
                  Cận dưới {summary.dsaturRes.maxClique}, đã dùng {summary.dsaturRes.chromaticUsed}
                </td>
                <td className="py-2.5 px-3 text-slate-500">N/A</td>
                <td className="py-2.5 px-3 text-slate-500">N/A</td>
              </tr>
              <tr>
                <td className="py-2.5 px-3 font-medium text-slate-800">5. Phân bố điểm </td>
                <td className="py-2.5 px-3 font-mono font-semibold text-teal-700 flex items-center gap-1">
                  <ShieldCheck className="w-4 h-4" /> {summary.egMetrics.safetyScore} / 100
                </td>
                <td className="py-2.5 px-3 font-mono text-slate-500">
                  {summary.rrMetrics.safetyScore} / 100
                </td>
                <td className="py-2.5 px-3 font-mono text-slate-500">
                  {summary.rndMetrics.safetyScore} / 100
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}