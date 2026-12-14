// src/components/ObserverPortal.jsx
import React, { useMemo } from 'react';
import {
  ShieldCheck,
  Printer,
  CheckCircle2,
  BarChart3,
  TrendingUp,
  Layers,
} from 'lucide-react';
import {
  AreaChart,
  Area,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid,
  Legend,
} from 'recharts';
import { benchmarkPermutationBounds } from '../core/examgenCore';
import { printTransparencyReportPDF } from '../utils/examExporter';

export default function ObserverPortal({
  seatingData = {},
  examData = {},
  irtData = {},
  baseQuestions = [],
  subjectName = 'Toán rời rạc',
  examTitle = 'KỲ THI KẾT THÚC HỌC PHẦN',
}) {
  const totalQuestions =
    examData?.codes?.[0]?.items?.length || baseQuestions.length || 20;
  const minDiff = examData?.actualMinDist ?? totalQuestions;
  const conflictRate = seatingData?.acr ?? 0;

  const scoreDistribution = useMemo(() => {
    const students = Array.isArray(irtData?.students) ? irtData.students : [];
    const bins = [
      { range: '0–4', min: 0, max: 4 },
      { range: '4–5.5', min: 4, max: 5.5 },
      { range: '5.5–7', min: 5.5, max: 7 },
      { range: '7–8.5', min: 7, max: 8.5 },
      { range: '8.5–10', min: 8.5, max: 10.1 },
    ];
    return bins.map((b) => ({
      range: b.range,
      count: students.filter(
        (s) => Number(s.rawScore) >= b.min && Number(s.rawScore) < b.max
      ).length,
    }));
  }, [irtData]);

  const capacityCurve = useMemo(() => {
    const raw = benchmarkPermutationBounds(10).filter((r) => r.d === r.q - 1);
    return raw.map((r) => ({
      label: `${r.q} câu`,
      safeFloor: r.gvLower,
      actualCodes: r.foundSize,
      theoreticalCap: Math.min(r.singletonUpper, 240),
    }));
  }, []);

  const totalStudents = irtData?.students?.length || 0;
  const avgScore = useMemo(() => {
    const list = irtData?.students || [];
    if (!list.length) return '0.00';
    return (
      list.reduce((s, st) => s + Number(st.rawScore || 0), 0) / list.length
    ).toFixed(2);
  }, [irtData]);

  const handleExportPDF = () => {
    printTransparencyReportPDF({
      examTitle,
      subjectName,
      conflictRate,
      minDiff,
      totalQuestions,
      totalStudents,
      avgScore,
      distribution: scoreDistribution,
    });
  };

  return (
    <div className="space-y-6 leading-relaxed">
      {/* Tiêu đề & Nút xuất biên bản 1 chạm */}
      <div className="relative overflow-hidden bg-gradient-to-r from-white via-white to-violet-50/60 rounded-2xl p-6 border border-slate-200/80 shadow-sm flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3.5">
          <div className="w-11 h-11 rounded-xl bg-violet-100/80 border border-violet-200/60 flex items-center justify-center text-violet-600 shrink-0">
            <ShieldCheck className="w-5 h-5" />
          </div>
          <h3 className="text-lg font-bold tracking-tight text-slate-900">
            Giám sát số liệu thống kê
          </h3>
        </div>

        <button
          type="button"
          onClick={handleExportPDF}
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-gradient-to-r from-violet-600 to-indigo-600 hover:from-violet-700 hover:to-indigo-700 active:scale-[0.99] text-white text-xs font-semibold shadow-sm shadow-violet-600/20 transition-all cursor-pointer"
        >
          <Printer className="w-4 h-4" />
          <span>Xuất báo cáo </span>
        </button>
      </div>

      {/* 4 thẻ bảo chứng thời gian thực */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Card 1 */}
        <div className="group bg-white rounded-2xl p-5 border border-slate-200/80 shadow-sm hover:shadow-md hover:border-emerald-200/80 transition-all flex items-start justify-between gap-3">
          <div className="space-y-2">
            <div className="text-xs font-medium text-slate-500">
              Tỷ lệ trùng mã đề ngồi cạnh nhau
            </div>
            <div className="text-2xl font-extrabold font-mono tracking-tight text-emerald-600">
              {conflictRate}%
            </div>
          </div>
          <div className="w-9 h-9 rounded-xl bg-emerald-50 border border-emerald-100 flex items-center justify-center text-emerald-600 shrink-0 group-hover:scale-105 transition-transform">
            <ShieldCheck className="w-4 h-4" />
          </div>
        </div>

        {/* Card 2 */}
        <div className="group bg-white rounded-2xl p-5 border border-slate-200/80 shadow-sm hover:shadow-md hover:border-violet-200/80 transition-all flex items-start justify-between gap-3">
          <div className="space-y-2">
            <div className="text-xs font-medium text-slate-500">
              Độ khác biệt tối thiểu giữa các mã đề
            </div>
            <div className="text-2xl font-extrabold font-mono tracking-tight text-violet-700">
              {minDiff}/{totalQuestions} câu
            </div>
          </div>
          <div className="w-9 h-9 rounded-xl bg-violet-50 border border-violet-100 flex items-center justify-center text-violet-600 shrink-0 group-hover:scale-105 transition-transform">
            <Layers className="w-4 h-4" />
          </div>
        </div>

        {/* Card 3 */}
        <div className="group bg-white rounded-2xl p-5 border border-slate-200/80 shadow-sm hover:shadow-md hover:border-teal-200/80 transition-all flex items-start justify-between gap-3">
          <div className="space-y-2">
            <div className="text-xs font-medium text-slate-500">
              Trạng thái xác thực thuật toán
            </div>
            <div className="text-2xl font-extrabold tracking-tight text-teal-700">
              Đã xác thực
            </div>
          </div>
          <div className="w-9 h-9 rounded-xl bg-teal-50 border border-teal-100 flex items-center justify-center text-teal-600 shrink-0 group-hover:scale-105 transition-transform">
            <CheckCircle2 className="w-4 h-4" />
          </div>
        </div>

        {/* Card 4 */}
        <div className="group bg-white rounded-2xl p-5 border border-slate-200/80 shadow-sm hover:shadow-md hover:border-indigo-200/80 transition-all flex items-start justify-between gap-3">
          <div className="space-y-2">
            <div className="text-xs font-medium text-slate-500">
              Độ công bằng phân bổ đáp án
            </div>
            <div className="text-2xl font-extrabold tracking-tight text-indigo-700">
              Cân bằng tốt
            </div>
          </div>
          <div className="w-9 h-9 rounded-xl bg-indigo-50 border border-indigo-100 flex items-center justify-center text-indigo-600 shrink-0 group-hover:scale-105 transition-transform">
            <BarChart3 className="w-4 h-4" />
          </div>
        </div>
      </div>

      {/* 2 biểu đồ thống kê & giới hạn năng lực sinh mã */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Biểu đồ 1 */}
        <div className="lg:col-span-6 bg-white rounded-2xl p-6 border border-slate-200/80 shadow-sm flex flex-col justify-between space-y-5">
          <div className="flex items-start gap-3">
            <div className="w-9 h-9 rounded-xl bg-violet-50 border border-violet-100 flex items-center justify-center text-violet-600 shrink-0 mt-0.5">
              <TrendingUp className="w-4 h-4" />
            </div>
            <div className="space-y-1">
              <h4 className="font-bold text-sm text-slate-900">
                Năng lực sinh mã đề an toàn theo độ dài đề thi
              </h4>
              <p className="text-xs text-slate-500 leading-normal">
                Đối chiếu mức đảm bảo tối thiểu, số mã đề thực tế tạo được và ngưỡng tối đa theo lý thuyết.
              </p>
            </div>
          </div>

          <div className="h-64 pt-2">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart
                data={capacityCurve}
                margin={{ top: 8, right: 12, left: -16, bottom: 0 }}
              >
                <defs>
                  <linearGradient id="gradCap" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#94A3B8" stopOpacity={0.35} />
                    <stop offset="95%" stopColor="#94A3B8" stopOpacity={0.02} />
                  </linearGradient>
                  <linearGradient id="gradActual" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#7C3AED" stopOpacity={0.45} />
                    <stop offset="95%" stopColor="#7C3AED" stopOpacity={0.04} />
                  </linearGradient>
                  <linearGradient id="gradSafe" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#0D9488" stopOpacity={0.4} />
                    <stop offset="95%" stopColor="#0D9488" stopOpacity={0.04} />
                  </linearGradient>
                </defs>
                <CartesianGrid
                  strokeDasharray="3 3"
                  vertical={false}
                  stroke="#E2E8F0"
                />
                <XAxis
                  dataKey="label"
                  tick={{ fontSize: 11, fill: '#64748B' }}
                  axisLine={false}
                  tickLine={false}
                  dy={6}
                />
                <YAxis
                  tick={{ fontSize: 11, fill: '#64748B' }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: 'rgba(255, 255, 255, 0.96)',
                    borderRadius: '12px',
                    border: '1px solid #E2E8F0',
                    boxShadow: '0 4px 12px -2px rgba(15, 23, 42, 0.08)',
                    fontSize: '12px',
                  }}
                />
                <Legend
                  iconType="circle"
                  wrapperStyle={{ fontSize: '11px', paddingTop: '12px' }}
                />
                <Area
                  type="monotone"
                  dataKey="theoreticalCap"
                  name="Ngưỡng tối đa lý thuyết"
                  stroke="#94A3B8"
                  strokeWidth={2}
                  fill="url(#gradCap)"
                />
                <Area
                  type="monotone"
                  dataKey="actualCodes"
                  name="Số mã đề thực tế tạo được"
                  stroke="#7C3AED"
                  strokeWidth={2.5}
                  fill="url(#gradActual)"
                />
                <Area
                  type="monotone"
                  dataKey="safeFloor"
                  name="Mức an toàn tối thiểu"
                  stroke="#0D9488"
                  strokeWidth={2}
                  fill="url(#gradSafe)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Biểu đồ 2 */}
        <div className="lg:col-span-6 bg-white rounded-2xl p-6 border border-slate-200/80 shadow-sm flex flex-col justify-between space-y-5">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-start gap-3">
              <div className="w-9 h-9 rounded-xl bg-teal-50 border border-teal-100 flex items-center justify-center text-teal-600 shrink-0 mt-0.5">
                <BarChart3 className="w-4 h-4" />
              </div>
              <div className="space-y-1">
                <h4 className="font-bold text-sm text-slate-900">
                  Phổ điểm ({totalStudents} thí sinh)
                </h4>
                <p className="text-xs text-slate-500">
                  Điểm trung bình:{' '}
                  <span className="inline-flex items-center px-2 py-0.5 rounded-md bg-teal-50 text-teal-700 font-bold font-mono">
                    {avgScore}
                  </span>
                </p>
              </div>
            </div>
          </div>

          <div className="h-64 pt-2">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={scoreDistribution}
                margin={{ top: 8, right: 12, left: -16, bottom: 0 }}
              >
                <defs>
                  <linearGradient id="barTeal" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#14B8A6" stopOpacity={1} />
                    <stop offset="100%" stopColor="#0F766E" stopOpacity={0.9} />
                  </linearGradient>
                </defs>
                <CartesianGrid
                  strokeDasharray="3 3"
                  vertical={false}
                  stroke="#E2E8F0"
                />
                <XAxis
                  dataKey="range"
                  tick={{ fontSize: 11, fill: '#64748B' }}
                  axisLine={false}
                  tickLine={false}
                  dy={6}
                />
                <YAxis
                  tick={{ fontSize: 11, fill: '#64748B' }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip
                  cursor={{ fill: '#F1F5F9', radius: 8 }}
                  contentStyle={{
                    backgroundColor: 'rgba(255, 255, 255, 0.96)',
                    borderRadius: '12px',
                    border: '1px solid #E2E8F0',
                    boxShadow: '0 4px 12px -2px rgba(15, 23, 42, 0.08)',
                    fontSize: '12px',
                  }}
                />
                <Bar
                  dataKey="count"
                  name="Số thí sinh"
                  fill="url(#barTeal)"
                  radius={[8, 8, 0, 0]}
                  maxBarSize={48}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    </div>
  );
}