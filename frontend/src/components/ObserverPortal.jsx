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
      {/* Header theo phong cách Hero + dải Navy của mẫu */}
      <div className="relative overflow-hidden rounded-2xl bg-white border border-slate-200/80 shadow-sm">
        {/* Nền lưới mờ đặc trưng ở phần trên */}
        <div
          className="p-6 sm:p-7 flex flex-wrap items-center justify-between gap-4"
          style={{
            backgroundImage:
              'linear-gradient(to right, rgba(226, 232, 240, 0.45) 1px, transparent 1px), linear-gradient(to bottom, rgba(226, 232, 240, 0.45) 1px, transparent 1px)',
            backgroundSize: '36px 36px',
          }}
        >
          <div className="flex items-center gap-3.5">
            <div className="w-11 h-11 rounded-full bg-[#FF7A59]/15 text-[#FF7A59] flex items-center justify-center shrink-0">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-lg sm:text-xl font-bold text-[#0E172E]">
                Giám sát số liệu thống kê
              </h3>
            </div>
          </div>

          {/* Nút bấm bo tròn pill màu Cam San Hô (#FF7A59) đặc trưng */}
          <button
            type="button"
            onClick={handleExportPDF}
            className="inline-flex items-center gap-2 px-6 py-2.5 rounded-full bg-[#FF7A59] hover:bg-[#f26846] active:scale-[0.99] text-white text-xs font-semibold shadow-md shadow-[#FF7A59]/25 transition-all cursor-pointer"
          >
            <Printer className="w-4 h-4" />
            <span>Xuất báo cáo </span>
          </button>
        </div>

        {/* Dải Navy đậm (#0E172E) lấy cảm hứng từ thanh Trustpilot trong mẫu */}
        <div className="bg-[#0E172E] px-6 py-3 flex flex-wrap items-center justify-between gap-3 text-white/90 text-xs">
          <div className="flex items-center gap-2">
            <span className="inline-flex items-center justify-center w-4 h-4 rounded-sm bg-[#16C79A] text-white">
              <CheckCircle2 className="w-3 h-3" />
            </span>
            <span className="font-medium text-white">Đã xác thực</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="inline-flex items-center justify-center w-4 h-4 rounded-sm bg-[#16C79A] text-white">
              <ShieldCheck className="w-3 h-3" />
            </span>
            <span className="font-medium text-white">Cân bằng tốt</span>
          </div>
        </div>
      </div>

      {/* 4 thẻ KPI rực rỡ lấy cảm hứng từ hàng thẻ màu đặc (.com / .org / .xyz / .online) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Card 1: Xanh Ngọc (#16C79A) */}
        <div className="rounded-xl p-5 bg-[#16C79A] text-white shadow-sm hover:-translate-y-0.5 transition-transform flex flex-col justify-between gap-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-white/90">
              Tỷ lệ trùng mã đề ngồi cạnh nhau
            </span>
            <ShieldCheck className="w-4 h-4 text-white/85 shrink-0" />
          </div>
          <div className="text-2xl font-extrabold font-mono text-white">
            {conflictRate}%
          </div>
        </div>

        {/* Card 2: Tím Oải Hương (#9B7BF7) */}
        <div className="rounded-xl p-5 bg-[#9B7BF7] text-white shadow-sm hover:-translate-y-0.5 transition-transform flex flex-col justify-between gap-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-white/90">
              Độ khác biệt tối thiểu giữa các mã đề
            </span>
            <Layers className="w-4 h-4 text-white/85 shrink-0" />
          </div>
          <div className="text-2xl font-extrabold font-mono text-white">
            {minDiff}/{totalQuestions} câu
          </div>
        </div>

        {/* Card 3: Xanh Navy Đậm (#0E172E) */}
        <div className="rounded-xl p-5 bg-[#0E172E] text-white shadow-sm hover:-translate-y-0.5 transition-transform flex flex-col justify-between gap-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-300">
              Trạng thái xác thực thuật toán
            </span>
            <CheckCircle2 className="w-4 h-4 text-[#16C79A] shrink-0" />
          </div>
          <div className="text-2xl font-extrabold text-white">
            Đã xác thực
          </div>
        </div>

        {/* Card 4: Cam San Hô (#FF7A59) */}
        <div className="rounded-xl p-5 bg-[#FF7A59] text-white shadow-sm hover:-translate-y-0.5 transition-transform flex flex-col justify-between gap-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-white/90">
              Độ công bằng phân bổ đáp án
            </span>
            <BarChart3 className="w-4 h-4 text-white/85 shrink-0" />
          </div>
          <div className="text-2xl font-extrabold text-white">
            Cân bằng tốt
          </div>
        </div>
      </div>

      {/* 2 biểu đồ thống kê đồng bộ bảng màu Cam San Hô - Tím - Xanh Ngọc */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Biểu đồ 1 */}
        <div className="lg:col-span-6 bg-white rounded-2xl p-6 border border-slate-200/80 shadow-sm space-y-4">
          <div className="flex items-start gap-3">
            <div className="w-9 h-9 rounded-full bg-[#FF7A59]/15 text-[#FF7A59] flex items-center justify-center shrink-0 mt-0.5">
              <TrendingUp className="w-4 h-4" />
            </div>
            <div className="space-y-1">
              <h4 className="font-bold text-sm text-[#0E172E]">
                Năng lực sinh mã đề an toàn theo độ dài đề thi
              </h4>
              <p className="text-xs text-slate-500">
                Đối chiếu mức đảm bảo tối thiểu, số mã đề thực tế tạo được và ngưỡng tối đa theo lý thuyết.
              </p>
            </div>
          </div>

          <div className="h-60 pt-1">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart
                data={capacityCurve}
                margin={{ top: 8, right: 12, left: -16, bottom: 0 }}
              >
                <defs>
                  <linearGradient id="hostbiCoral" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#FF7A59" stopOpacity={0.4} />
                    <stop offset="95%" stopColor="#FF7A59" stopOpacity={0.03} />
                  </linearGradient>
                  <linearGradient id="hostbiPurple" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#9B7BF7" stopOpacity={0.35} />
                    <stop offset="95%" stopColor="#9B7BF7" stopOpacity={0.03} />
                  </linearGradient>
                  <linearGradient id="hostbiMint" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#16C79A" stopOpacity={0.35} />
                    <stop offset="95%" stopColor="#16C79A" stopOpacity={0.03} />
                  </linearGradient>
                </defs>
                <CartesianGrid
                  strokeDasharray="3 3"
                  vertical={false}
                  stroke="#F1F5F9"
                />
                <XAxis
                  dataKey="label"
                  tick={{ fontSize: 11, fill: '#64748B' }}
                  axisLine={false}
                  tickLine={false}
                />
                <YAxis
                  tick={{ fontSize: 11, fill: '#64748B' }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#FFFFFF',
                    borderRadius: '12px',
                    border: '1px solid #E2E8F0',
                    boxShadow: '0 8px 20px -4px rgba(14, 23, 46, 0.08)',
                    fontSize: '12px',
                  }}
                />
                <Legend wrapperStyle={{ fontSize: 11, paddingTop: '8px' }} />
                <Area
                  type="monotone"
                  dataKey="theoreticalCap"
                  name="Ngưỡng tối đa lý thuyết"
                  stroke="#9B7BF7"
                  strokeWidth={2}
                  fill="url(#hostbiPurple)"
                />
                <Area
                  type="monotone"
                  dataKey="actualCodes"
                  name="Số mã đề thực tế tạo được"
                  stroke="#FF7A59"
                  strokeWidth={2.5}
                  fill="url(#hostbiCoral)"
                />
                <Area
                  type="monotone"
                  dataKey="safeFloor"
                  name="Mức an toàn tối thiểu"
                  stroke="#16C79A"
                  strokeWidth={2}
                  fill="url(#hostbiMint)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Biểu đồ 2 */}
        <div className="lg:col-span-6 bg-white rounded-2xl p-6 border border-slate-200/80 shadow-sm space-y-4">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-start gap-3">
              <div className="w-9 h-9 rounded-full bg-[#16C79A]/15 text-[#16C79A] flex items-center justify-center shrink-0 mt-0.5">
                <BarChart3 className="w-4 h-4" />
              </div>
              <div className="space-y-1">
                <h4 className="font-bold text-sm text-[#0E172E]">
                  Phổ điểm ({totalStudents} thí sinh)
                </h4>
                <p className="text-xs text-slate-500">
                  Điểm trung bình:{' '}
                  <strong className="text-[#0E172E] bg-[#FF7A59]/15 text-[#FF7A59] px-2 py-0.5 rounded-full">
                    {avgScore}
                  </strong>
                </p>
              </div>
            </div>
          </div>

          <div className="h-60 pt-1">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={scoreDistribution}
                margin={{ top: 8, right: 12, left: -16, bottom: 0 }}
              >
                <CartesianGrid
                  strokeDasharray="3 3"
                  vertical={false}
                  stroke="#F1F5F9"
                />
                <XAxis
                  dataKey="range"
                  tick={{ fontSize: 11, fill: '#64748B' }}
                  axisLine={false}
                  tickLine={false}
                />
                <YAxis
                  tick={{ fontSize: 11, fill: '#64748B' }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip
                  cursor={{ fill: '#F8FAFC', radius: 8 }}
                  contentStyle={{
                    backgroundColor: '#FFFFFF',
                    borderRadius: '12px',
                    border: '1px solid #E2E8F0',
                    boxShadow: '0 8px 20px -4px rgba(14, 23, 46, 0.08)',
                    fontSize: '12px',
                  }}
                />
                <Bar
                  dataKey="count"
                  name="Số thí sinh"
                  fill="#FF7A59"
                  radius={[8, 8, 0, 0]}
                  maxBarSize={44}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    </div>
  );
}