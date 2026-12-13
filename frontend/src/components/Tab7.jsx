// src/components/Tab7.jsx
import React, { useState, useMemo } from 'react';
import { SlidersHorizontal, AlertCircle, CheckCircle2 } from 'lucide-react';
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid,
  Legend,
} from 'recharts';
import { detectCollusionWollack } from '../core/examgenCore';

export default function Tab7({ seatingData = {}, irtData = {} }) {
  const [zThreshold, setZThreshold] = useState(3.0);

  const analysis = useMemo(
    () => detectCollusionWollack(seatingData?.roster || [], irtData?.students || [], zThreshold),
    [seatingData, irtData, zThreshold]
  );

  const flaggedCount = analysis.pairs.filter((p) => p.isFlagged).length;

  return (
    <div className="space-y-5 leading-relaxed">
      <div className="bg-white rounded-2xl p-6 border border-slate-200/80 shadow-2xs flex flex-wrap items-center justify-between gap-4">
        <div>
          <span className="px-2.5 py-0.5 rounded-full bg-violet-50 text-violet-700 border border-violet-200/80 text-xs font-medium">
            Phân tích tương đồng &amp; Đồ thị chỗ ngồi
          </span>
          <h3 className="text-base font-bold text-slate-900 mt-1.5">
            Đối chiếu mức trùng khớp bài làm kết hợp khoảng cách ghế
          </h3>
          <p className="text-xs text-slate-500 mt-0.5">
            Kết hợp chỉ số trùng khớp thống kê và khoảng cách trên lưới ghế giúp đánh giá khách quan, giảm nhiễu thống kê.
          </p>
        </div>

        <div className="bg-slate-50 px-4 py-3 rounded-xl border border-slate-200/80 space-y-1">
          <div className="text-xs font-medium text-slate-800">
            Ngưỡng cảnh báo trùng bài (Wollack z):{' '}
            <span className="font-mono font-semibold text-violet-700">
              {zThreshold.toFixed(1)}
            </span>
          </div>
          <input
            type="range"
            min="2.5"
            max="4.5"
            step="0.1"
            value={zThreshold}
            onChange={(e) => setZThreshold(Number(e.target.value))}
            className="w-48 accent-violet-600"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-7 bg-white rounded-2xl p-6 border border-slate-200/80 shadow-2xs space-y-4">
          <h4 className="font-bold text-sm text-slate-900 flex items-center gap-2">
            <SlidersHorizontal className="w-4 h-4 text-violet-600" />
            <span>Bảng đối chiếu kép ({flaggedCount} cặp vượt ngưỡng &amp; gần ghế)</span>
          </h4>

          <div className="overflow-x-auto max-h-80 rounded-xl border border-slate-200/80">
            <table className="w-full text-xs text-left border-collapse">
              <thead className="bg-slate-50 text-slate-600 font-semibold sticky top-0">
                <tr>
                  <th className="py-2.5 px-3">Cặp thí sinh</th>
                  <th className="py-2.5 px-3">Khoảng cách</th>
                  <th className="py-2.5 px-3">Chỉ số (z)</th>
                  <th className="py-2.5 px-3">Trạng thái đối chiếu</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {analysis.pairs.map((p) => (
                  <tr
                    key={p.id}
                    className={p.isFlagged ? 'bg-amber-50/60' : 'hover:bg-slate-50'}
                  >
                    <td className="py-2.5 px-3">
                      <div className="font-semibold text-slate-900">{p.s1}</div>
                      <div className="text-slate-500">{p.s2}</div>
                    </td>
                    <td className="py-2.5 px-3 font-mono text-slate-700">d = {p.dist}</td>
                    <td className="py-2.5 px-3 font-mono font-semibold text-slate-900">
                      {p.zScore}
                    </td>
                    <td className="py-2.5 px-3">
                      {p.isFlagged ? (
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-amber-100 text-amber-800 font-medium">
                          <AlertCircle className="w-3.5 h-3.5" /> Cần rà soát ({p.wrongMatch})
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-teal-50 text-teal-800 border border-teal-200 font-medium">
                          <CheckCircle2 className="w-3.5 h-3.5" /> Bình thường
                        </span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="lg:col-span-5 bg-white rounded-2xl p-6 border border-slate-200/80 shadow-2xs space-y-3">
          <h4 className="font-bold text-sm text-slate-900">
            So sánh tỷ lệ báo động giả (FPR %)
          </h4>
          <p className="text-xs text-slate-500">
            Đối chiếu tỷ lệ nhiễu khi chỉ xét thống kê đơn lẻ và khi kết hợp đồ thị vị trí ghế.
          </p>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={analysis.fprCurve}>
                <CartesianGrid strokeDasharray="3 3" stroke="#F1F5F9" />
                <XAxis dataKey="z" tick={{ fontSize: 11 }} />
                <YAxis tick={{ fontSize: 11 }} />
                <Tooltip />
                <Legend />
                <Line
                  type="monotone"
                  dataKey="withoutSeatGraph"
                  name="Thống kê đơn lẻ (%)"
                  stroke="#94A3B8"
                  strokeWidth={2}
                />
                <Line
                  type="monotone"
                  dataKey="withSeatGraph"
                  name="Kết hợp đồ thị ghế (%)"
                  stroke="#7C3AED"
                  strokeWidth={2.5}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    </div>
  );
}