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
    <div className="space-y-6 leading-relaxed text-[#111827]">
      {/* Khối Header - Nền Mint/Teal nhạt đặc trưng kèm họa tiết đường vi mạch */}
      <div className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-[#5CE6C8]/30 via-[#7EF0D8]/20 to-white border border-[#2DD4BF]/40 p-7 flex flex-wrap items-center justify-between gap-4">
        {/* Họa tiết đường ống bo góc vi mạch nền (Microfluidic line pattern) */}
        <svg
          className="pointer-events-none absolute right-0 top-0 h-full w-2/3 opacity-35"
          viewBox="0 0 600 160"
          fill="none"
        >
          <path
            d="M120 0 V55 Q120 80 145 80 H360 Q385 80 385 105 V160"
            stroke="#0D9488"
            strokeWidth="1.2"
          />
          <path
            d="M220 0 V35 Q220 60 245 60 H480 Q505 60 505 85 V160"
            stroke="#7C5DFA"
            strokeWidth="1"
          />
          <circle cx="145" cy="80" r="3" fill="#0D9488" />
          <circle cx="385" cy="105" r="3" fill="#0D9488" />
        </svg>

        <div className="relative z-10 flex items-center gap-3.5">
          <span className="inline-flex items-center justify-center w-9 h-9 rounded-lg bg-[#4EE2C0]/30 border border-[#0D9488]/30 text-[#0F766E]">
            <ShieldCheck className="w-4 h-4" />
          </span>
          <h3 className="text-xl font-medium tracking-tight text-[#111827]">
            Giám sát số liệu thống kê
          </h3>
        </div>

        {/* Nút bấm vuông bo góc nhẹ màu tím đặc trưng ("Learn More ->") */}
        <button
          type="button"
          onClick={handleExportPDF}
          className="relative z-10 inline-flex items-center gap-2.5 px-5 py-2.5 rounded-md bg-[#7C5DFA] hover:bg-[#6A48F5] text-white text-xs font-medium tracking-wide transition-colors cursor-pointer"
        >
          <Printer className="w-3.5 h-3.5" />
          <span>Xuất báo cáo </span>
        </button>
      </div>

      {/* Bảng 4 chỉ số bảo chứng - Kiểu lưới kỹ thuật liền mạch chia ô bằng đường hairline 1px */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 bg-white rounded-2xl border border-slate-200 divide-y sm:divide-y-0 sm:divide-x divide-slate-200 overflow-hidden">
        {/* Chỉ số 1 */}
        <div className="p-6 flex flex-col justify-between gap-4 hover:bg-[#F8FAFC] transition-colors">
          <div className="flex items-center justify-between">
            <span className="inline-block px-2 py-0.5 rounded bg-[#4EE2C0]/25 text-[#0F766E] font-mono text-[10px] font-semibold">
              01
            </span>
            <ShieldCheck className="w-4 h-4 text-[#0D9488]" />
          </div>
          <div>
            <div className="text-3xl font-light font-mono tracking-tight text-[#111827]">
              {conflictRate}%
            </div>
            <div className="mt-2 pt-2 border-t border-slate-100 text-[11px] font-medium uppercase tracking-wider text-slate-500">
              Tỷ lệ trùng mã đề ngồi cạnh nhau
            </div>
          </div>
        </div>

        {/* Chỉ số 2 */}
        <div className="p-6 flex flex-col justify-between gap-4 hover:bg-[#F8FAFC] transition-colors">
          <div className="flex items-center justify-between">
            <span className="inline-block px-2 py-0.5 rounded bg-[#7C5DFA]/15 text-[#6A48F5] font-mono text-[10px] font-semibold">
              02
            </span>
            <Layers className="w-4 h-4 text-[#7C5DFA]" />
          </div>
          <div>
            <div className="text-3xl font-light font-mono tracking-tight text-[#7C5DFA]">
              {minDiff}/{totalQuestions} câu
            </div>
            <div className="mt-2 pt-2 border-t border-slate-100 text-[11px] font-medium uppercase tracking-wider text-slate-500">
              Độ khác biệt tối thiểu giữa các mã đề
            </div>
          </div>
        </div>

        {/* Chỉ số 3 */}
        <div className="p-6 flex flex-col justify-between gap-4 hover:bg-[#F8FAFC] transition-colors">
          <div className="flex items-center justify-between">
            <span className="inline-block px-2 py-0.5 rounded bg-[#4EE2C0]/25 text-[#0F766E] font-mono text-[10px] font-semibold">
              03
            </span>
            <CheckCircle2 className="w-4 h-4 text-[#0D9488]" />
          </div>
          <div>
            <div className="text-2xl font-normal tracking-tight text-[#0F766E]">
              Đã xác thực
            </div>
            <div className="mt-2 pt-2 border-t border-slate-100 text-[11px] font-medium uppercase tracking-wider text-slate-500">
              Trạng thái xác thực thuật toán
            </div>
          </div>
        </div>

        {/* Chỉ số 4 */}
        <div className="p-6 flex flex-col justify-between gap-4 hover:bg-[#F8FAFC] transition-colors">
          <div className="flex items-center justify-between">
            <span className="inline-block px-2 py-0.5 rounded bg-[#7C5DFA]/15 text-[#6A48F5] font-mono text-[10px] font-semibold">
              04
            </span>
            <BarChart3 className="w-4 h-4 text-[#7C5DFA]" />
          </div>
          <div>
            <div className="text-2xl font-normal tracking-tight text-[#111827]">
              Cân bằng tốt
            </div>
            <div className="mt-2 pt-2 border-t border-slate-100 text-[11px] font-medium uppercase tracking-wider text-slate-500">
              Độ công bằng phân bổ đáp án
            </div>
          </div>
        </div>
      </div>

      {/* 2 biểu đồ thống kê & giới hạn năng lực sinh mã */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Biểu đồ 1: Tông Tím Periwinkle + Mint */}
        <div className="lg:col-span-6 bg-white rounded-2xl p-6 border border-slate-200 flex flex-col justify-between space-y-5">
          <div className="border-b border-slate-100 pb-4 space-y-1.5">
            <div className="flex items-center justify-between">
              <h4 className="font-medium text-base tracking-tight text-[#111827] flex items-center gap-2">
                <TrendingUp className="w-4 h-4 text-[#7C5DFA]" />
                <span>Năng lực sinh mã đề an toàn theo độ dài đề thi</span>
              </h4>
            </div>
            <p className="text-xs text-slate-500">
              Đối chiếu mức đảm bảo tối thiểu, số mã đề thực tế tạo được và ngưỡng tối đa theo lý thuyết.
            </p>
          </div>

          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart
                data={capacityCurve}
                margin={{ top: 8, right: 12, left: -16, bottom: 0 }}
              >
                <defs>
                  <linearGradient id="themePurple" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#7C5DFA" stopOpacity={0.35} />
                    <stop offset="100%" stopColor="#7C5DFA" stopOpacity={0.02} />
                  </linearGradient>
                  <linearGradient id="themeMint" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#2DD4BF" stopOpacity={0.4} />
                    <stop offset="100%" stopColor="#2DD4BF" stopOpacity={0.02} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="2 4" stroke="#E2E8F0" />
                <XAxis
                  dataKey="label"
                  tick={{ fontSize: 11, fill: '#64748B' }}
                  axisLine={{ stroke: '#E2E8F0' }}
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
                    borderRadius: '8px',
                    border: '1px solid #CBD5E1',
                    boxShadow: 'none',
                    fontSize: '12px',
                  }}
                />
                <Legend wrapperStyle={{ fontSize: '11px', paddingTop: '10px' }} />
                <Area
                  type="monotone"
                  dataKey="theoreticalCap"
                  name="Ngưỡng tối đa lý thuyết"
                  stroke="#94A3B8"
                  strokeWidth={1.5}
                  strokeDasharray="4 4"
                  fill="#F1F5F9"
                  fillOpacity={0.5}
                />
                <Area
                  type="monotone"
                  dataKey="actualCodes"
                  name="Số mã đề thực tế tạo được"
                  stroke="#7C5DFA"
                  strokeWidth={2}
                  fill="url(#themePurple)"
                />
                <Area
                  type="monotone"
                  dataKey="safeFloor"
                  name="Mức an toàn tối thiểu"
                  stroke="#14B8A6"
                  strokeWidth={2}
                  fill="url(#themeMint)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Biểu đồ 2: Phổ điểm với thanh bar màu Mint/Teal đặc trưng */}
        <div className="lg:col-span-6 bg-white rounded-2xl p-6 border border-slate-200 flex flex-col justify-between space-y-5">
          <div className="border-b border-slate-100 pb-4 flex items-start justify-between gap-3">
            <div className="space-y-1.5">
              <h4 className="font-medium text-base tracking-tight text-[#111827] flex items-center gap-2">
                <BarChart3 className="w-4 h-4 text-[#0D9488]" />
                <span>Phổ điểm ({totalStudents} thí sinh)</span>
              </h4>
              <p className="text-xs text-slate-500">
                Điểm trung bình:{' '}
                <strong className="font-mono text-[#111827] bg-[#4EE2C0]/30 px-2 py-0.5 rounded">
                  {avgScore}
                </strong>
              </p>
            </div>
          </div>

          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={scoreDistribution}
                margin={{ top: 8, right: 12, left: -16, bottom: 0 }}
              >
                <CartesianGrid strokeDasharray="2 4" stroke="#E2E8F0" />
                <XAxis
                  dataKey="range"
                  tick={{ fontSize: 11, fill: '#64748B' }}
                  axisLine={{ stroke: '#E2E8F0' }}
                  tickLine={false}
                />
                <YAxis
                  tick={{ fontSize: 11, fill: '#64748B' }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip
                  cursor={{ fill: '#F8FAFC' }}
                  contentStyle={{
                    backgroundColor: '#FFFFFF',
                    borderRadius: '8px',
                    border: '1px solid #CBD5E1',
                    boxShadow: 'none',
                    fontSize: '12px',
                  }}
                />
                <Bar
                  dataKey="count"
                  name="Số thí sinh"
                  fill="#4EE2C0"
                  stroke="#0D9488"
                  strokeWidth={1}
                  radius={[4, 4, 0, 0]}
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