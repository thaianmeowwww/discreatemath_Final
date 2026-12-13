// src/components/Tab6.jsx
import React, { useState, useMemo } from 'react';
import {
  BarChart,
  Bar,
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid,
  ReferenceLine,
} from 'recharts';
import {
  Play,
  Award,
  AlertTriangle,
  CheckCircle2,
  BarChart3,
  Target,
  Activity,
  Info,
} from 'lucide-react';
import { simulateAndAnalyzeIRT } from '../core/examgenCore';

const calcMeanSD = (values) => {
  if (!values || values.length === 0) return { mean: 0, sd: 0 };
  const n = values.length;
  const mean = values.reduce((sum, v) => sum + v, 0) / n;
  const variance = values.reduce((sum, v) => sum + (v - mean) ** 2, 0) / Math.max(1, n - 1);
  return { mean, sd: Math.sqrt(variance) };
};

const evaluateItemQuality = (a, b) => {
  let discLabel = 'Trung bình';
  if (a < 0.65) discLabel = 'Phân biệt thấp';
  else if (a >= 1.7) discLabel = 'Phân biệt rất cao';
  else if (a >= 1.35) discLabel = 'Phân biệt cao';
  else if (a >= 0.65) discLabel = 'Phân biệt tốt';

  let diffLabel = 'Trung bình';
  if (b < -2.0) diffLabel = 'Khá dễ';
  else if (b < -0.5) diffLabel = 'Dễ';
  else if (b > 2.0) diffLabel = 'Khá khó';
  else if (b > 0.5) diffLabel = 'Khó';

  const needsReview = a < 0.65 || Math.abs(b) > 2.5;
  const isExcellent = a >= 1.35 && Math.abs(b) <= 2.0;

  return {
    discLabel,
    diffLabel,
    needsReview,
    status: needsReview ? 'Nên tinh chỉnh' : isExcellent ? 'Rất tốt' : 'Đạt chuẩn',
    badgeClass: needsReview
      ? 'bg-amber-50 text-amber-800 border-amber-200'
      : isExcellent
      ? 'bg-teal-50 text-teal-800 border-teal-200'
      : 'bg-slate-100 text-slate-700 border-slate-200',
  };
};

const classifyTheta = (theta) => {
  if (theta >= 1.5) return { label: 'Xuất sắc', cls: 'bg-teal-100 text-teal-800' };
  if (theta >= 0.5) return { label: 'Giỏi', cls: 'bg-violet-50 text-violet-700' };
  if (theta >= -0.5) return { label: 'Khá / TB', cls: 'bg-slate-100 text-slate-700' };
  if (theta >= -1.5) return { label: 'Cần củng cố', cls: 'bg-amber-50 text-amber-700' };
  return { label: 'Cần hỗ trợ', cls: 'bg-rose-50 text-rose-700' };
};

export default function Tab6({ baseQuestions = [], examData, irtData, setIrtData }) {
  const [selectedQIdx, setSelectedQIdx] = useState(0);
  const [sampleSize, setSampleSize] = useState(irtData?.students?.length || 112);
  const [itemFilter, setItemFilter] = useState('all');
  const [studentView, setStudentView] = useState('top');

  const itemStats = irtData?.itemStats || [];
  const students = irtData?.students || [];
  const spectrum = irtData?.spectrum || [];
  const selectedStat = itemStats[selectedQIdx] || itemStats[0] || null;

  const curveData = useMemo(() => {
    if (!selectedStat || !irtData?.buildICCAndTIF) return [];
    const rawCurve = irtData.buildICCAndTIF(
      Number(selectedStat.aParam),
      Number(selectedStat.bParam),
      Number(selectedStat.cParam ?? 0.25)
    );
    return rawCurve.map((pt) => ({
      ...pt,
      se: pt.tif > 0 ? Number((1 / Math.sqrt(pt.tif)).toFixed(2)) : null,
    }));
  }, [irtData, selectedStat]);

  const summaryStats = useMemo(() => {
    const thetaStats = calcMeanSD(students.map((s) => Number(s.theta || 0)));
    const rawScoreStats = calcMeanSD(students.map((s) => Number(s.rawScore || 0)));
    const hsaStats = calcMeanSD(students.map((s) => Number(s.hsaScore150 || 0)));
    const vactStats = calcMeanSD(students.map((s) => Number(s.vactScore1200 || 0)));

    const evaluatedItems = itemStats.map((st) => ({
      ...st,
      eval: evaluateItemQuality(Number(st.aParam), Number(st.bParam)),
    }));

    const reviewCount = evaluatedItems.filter((i) => i.eval.needsReview).length;
    const goodCount = evaluatedItems.length - reviewCount;
    const peakTif = curveData.reduce(
      (best, cur) => (cur.tif > best.tif ? cur : best),
      { theta: 0, tif: 0, se: 0 }
    );

    return {
      totalStudents: students.length || sampleSize,
      thetaStats,
      rawScoreStats,
      hsaStats,
      vactStats,
      evaluatedItems,
      reviewCount,
      goodCount,
      peakTif,
    };
  }, [students, itemStats, curveData, sampleSize]);

  const filteredItems = useMemo(() => {
    return summaryStats.evaluatedItems
      .map((item, originalIdx) => ({ ...item, originalIdx }))
      .filter((item) => {
        if (itemFilter === 'review') return item.eval.needsReview;
        if (itemFilter === 'good') return !item.eval.needsReview;
        return true;
      });
  }, [summaryStats.evaluatedItems, itemFilter]);

  const displayedStudents = useMemo(() => {
    if (students.length === 0) return [];
    const sorted = [...students].sort((a, b) => Number(b.theta) - Number(a.theta));
    const total = sorted.length;

    const withRank = sorted.map((st, idx) => ({
      ...st,
      rank: idx + 1,
      percentile: Math.max(1, Math.round(((total - idx) / total) * 100)),
      level: classifyTheta(Number(st.theta)),
    }));

    if (studentView === 'top') return withRank.slice(0, 6);
    if (studentView === 'low') return withRank.slice(-6).reverse();
    const midStart = Math.max(0, Math.floor(total / 2) - 3);
    return withRank.slice(midStart, midStart + 6);
  }, [students, studentView]);

  const handleRunSimulation = (size) => {
    setSampleSize(size);
    const questions = baseQuestions.length ? baseQuestions : itemStats;
    setIrtData?.(simulateAndAnalyzeIRT(size, questions));
    setSelectedQIdx(0);
  };

  const selectedEval = selectedStat
    ? evaluateItemQuality(Number(selectedStat.aParam), Number(selectedStat.bParam))
    : null;
  const inflectionProb = selectedStat
    ? Math.round(((1 + Number(selectedStat.cParam ?? 0.25)) / 2) * 100)
    : 50;

  return (
    <div className="space-y-5 leading-relaxed">
      <div className="bg-white rounded-2xl p-6 border border-slate-200/80 shadow-2xs flex flex-wrap items-center justify-between gap-4">
        <div>
          <span className="px-2.5 py-0.5 rounded-full bg-violet-50 text-violet-700 border border-violet-200/80 text-xs font-medium">
            Báo cáo kết quả &amp; Phân tích 3PL-IRT
          </span>
          <h3 className="text-base font-bold text-slate-900 mt-1.5">
            Thống kê {summaryStats.totalStudents.toLocaleString('vi-VN')} lượt làm bài
          </h3>
          <p className="text-xs text-slate-500 mt-0.5">
            Điểm HSA và V-ACT là số liệu tham khảo theo mô hình; khi tải file điểm mới hệ thống sẽ cập nhật ngay.
          </p>
        </div>

        <button
          type="button"
          onClick={() => handleRunSimulation(2000)}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-violet-600 hover:bg-violet-700 text-white text-xs font-semibold cursor-pointer transition"
        >
          <Play className="w-3.5 h-3.5" />
          <span>Mô phỏng 2.000 lượt</span>
        </button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white rounded-2xl p-4 border border-slate-200/80 shadow-2xs">
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span>Điểm trung bình (thang 10)</span>
            <BarChart3 className="w-4 h-4 text-violet-600" />
          </div>
          <div className="mt-2 flex items-baseline gap-1.5">
            <span className="text-xl font-bold text-slate-900 font-mono">
              {summaryStats.rawScoreStats.mean.toFixed(2)}
            </span>
            <span className="text-xs text-slate-500 font-mono">
              ± {summaryStats.rawScoreStats.sd.toFixed(2)} / 10
            </span>
          </div>
          <p className="text-[11px] text-slate-500 mt-1">
            Độ lệch chuẩn quanh điểm trung bình: ±{summaryStats.rawScoreStats.sd.toFixed(2)}.
          </p>
        </div>

        <div className="bg-white rounded-2xl p-4 border border-slate-200/80 shadow-2xs">
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span>Điểm tham khảo HSA / V-ACT</span>
            <Award className="w-4 h-4 text-violet-600" />
          </div>
          <div className="mt-2 flex items-baseline gap-3 font-mono">
            <div>
              <span className="text-xl font-bold text-violet-700">
                {Math.round(summaryStats.hsaStats.mean || irtData?.avgHSA || 0)}
              </span>
              <span className="text-[11px] text-slate-500">/150</span>
            </div>
            <span className="text-slate-300">|</span>
            <div>
              <span className="text-xl font-bold text-teal-700">
                {Math.round(summaryStats.vactStats.mean || irtData?.avgVACT || 0)}
              </span>
              <span className="text-[11px] text-slate-500">/1200</span>
            </div>
          </div>
          <p className="text-[11px] text-slate-500 mt-1">
            Quy đổi tham khảo từ năng lực ước tính θ.
          </p>
        </div>

        <div className="bg-white rounded-2xl p-4 border border-slate-200/80 shadow-2xs">
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span>Chất lượng câu hỏi</span>
            <Target className="w-4 h-4 text-violet-600" />
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-xl font-bold text-slate-900 font-mono">
              {itemStats.length ? `${summaryStats.goodCount}/${itemStats.length}` : '—'}
            </span>
            <span className="text-xs font-semibold text-teal-700">
              {itemStats.length ? 'đạt chuẩn' : 'chưa có câu'}
            </span>
          </div>
          <p className="text-[11px] text-slate-500 mt-1">
            {summaryStats.reviewCount > 0 ? (
              <span className="text-amber-700 font-medium">
                {summaryStats.reviewCount} câu nên tinh chỉnh thêm.
              </span>
            ) : (
              'Các câu hỏi nằm trong ngưỡng tham khảo.'
            )}
          </p>
        </div>

        <div className="bg-white rounded-2xl p-4 border border-slate-200/80 shadow-2xs">
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span>Đỉnh thông tin đề thi</span>
            <Activity className="w-4 h-4 text-violet-600" />
          </div>
          <div className="mt-2 flex items-baseline gap-2 font-mono">
            <span className="text-xl font-bold text-slate-900">
              θ = {Number(summaryStats.peakTif.theta || 0).toFixed(1)}
            </span>
            <span className="text-xs text-slate-500">(đo rõ nhất)</span>
          </div>
          <p className="text-[11px] text-slate-500 mt-1">
            Vùng năng lực đề cung cấp nhiều thông tin nhất.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <div className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-2xs">
          <h4 className="font-bold text-sm text-slate-900 mb-1">Phân bố mức năng lực (θ)</h4>
          <p className="text-[11px] text-slate-500 mb-3">
            Số lượng thí sinh theo từng khoảng năng lực ước tính.
          </p>
          <div className="h-52">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={spectrum}>
                <CartesianGrid strokeDasharray="3 3" stroke="#F1F5F9" />
                <XAxis dataKey="label" tick={{ fontSize: 10 }} />
                <YAxis tick={{ fontSize: 10 }} />
                <Tooltip />
                <Bar dataKey="count" name="Thí sinh" fill="#7C3AED" radius={[5, 5, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-2xs">
          <div className="flex items-center justify-between mb-1">
            <h4 className="font-bold text-sm text-slate-900">
              Đường cong ICC: {selectedStat?.id || '—'}
            </h4>
            {selectedEval && (
              <span
                className={`px-2 py-0.5 rounded-full text-[10px] font-semibold border ${selectedEval.badgeClass}`}
              >
                {selectedEval.status}
              </span>
            )}
          </div>
          <p className="text-[11px] text-slate-500 mb-3">
            {selectedEval
              ? `${selectedEval.diffLabel} (b=${selectedStat.bParam}), ${selectedEval.discLabel.toLowerCase()} (a=${selectedStat.aParam})`
              : 'Chọn một câu hỏi bên dưới để xem ICC.'}
          </p>
          <div className="h-52">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={curveData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#F1F5F9" />
                <XAxis dataKey="theta" tick={{ fontSize: 10 }} />
                <YAxis domain={[0, 100]} tick={{ fontSize: 10 }} unit="%" />
                <Tooltip />
                <ReferenceLine y={inflectionProb} stroke="#94A3B8" strokeDasharray="3 3" />
                <Line
                  type="monotone"
                  dataKey="prob"
                  name="Xác suất đúng (%)"
                  stroke="#14B8A6"
                  strokeWidth={2.5}
                  dot={false}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-2xs">
          <h4 className="font-bold text-sm text-slate-900 mb-1">Hàm thông tin đề I(θ)</h4>
          <p className="text-[11px] text-slate-500 mb-3">
            Mức độ chính xác đo lường của đề trên thang năng lực.
          </p>
          <div className="h-52">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={curveData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#F1F5F9" />
                <XAxis dataKey="theta" tick={{ fontSize: 10 }} />
                <YAxis tick={{ fontSize: 10 }} />
                <Tooltip />
                <Line
                  type="monotone"
                  dataKey="tif"
                  name="Thông tin I(θ)"
                  stroke="#0F172A"
                  strokeWidth={2.5}
                  dot={false}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      <div className="bg-white rounded-2xl p-6 border border-slate-200/80 shadow-2xs space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h4 className="font-bold text-sm text-slate-900 flex items-center gap-1.5">
            <Award className="w-4 h-4 text-violet-600" />
            <span>Bảng điểm &amp; phân loại thí sinh</span>
          </h4>

          <div className="inline-flex rounded-full bg-slate-100 p-0.5 text-xs font-medium">
            {[
              { key: 'top', label: 'Nhóm dẫn đầu' },
              { key: 'mid', label: 'Nhóm trung bình' },
              { key: 'low', label: 'Nhóm cần củng cố' },
            ].map((tab) => (
              <button
                key={tab.key}
                type="button"
                onClick={() => setStudentView(tab.key)}
                className={`px-3 py-1 rounded-full cursor-pointer transition ${
                  studentView === tab.key
                    ? 'bg-white text-slate-900 shadow-2xs font-semibold'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        <div className="overflow-x-auto rounded-xl border border-slate-200/80">
          <table className="w-full text-left text-xs border-collapse">
            <thead className="bg-slate-50 text-slate-600 font-semibold">
              <tr>
                <th className="py-2.5 px-4">Hạng / SBD</th>
                <th className="py-2.5 px-4">Họ và tên</th>
                <th className="py-2.5 px-4">Số câu đúng</th>
                <th className="py-2.5 px-4">Theta (θ)</th>
                <th className="py-2.5 px-4">Điểm (/10)</th>
                <th className="py-2.5 px-4 text-violet-700">HSA (/150)</th>
                <th className="py-2.5 px-4 text-teal-700">V-ACT (/1200)</th>
                <th className="py-2.5 px-4">Xếp loại</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {displayedStudents.map((st) => (
                <tr key={`${st.studentId}-${st.rank}`} className="hover:bg-slate-50">
                  <td className="py-2 px-4 font-mono">
                    <span className="text-slate-400 mr-1.5">#{st.rank}</span>
                    <span className="font-semibold text-slate-900">{st.studentId}</span>
                  </td>
                  <td className="py-2 px-4 text-slate-800">{st.fullName}</td>
                  <td className="py-2 px-4 font-mono">
                    {st.correctCount}/{itemStats.length}
                  </td>
                  <td className="py-2 px-4 font-mono font-semibold text-slate-800">
                    {Number(st.theta) > 0 ? `+${st.theta}` : st.theta}
                  </td>
                  <td className="py-2 px-4 font-mono">{st.rawScore}</td>
                  <td className="py-2 px-4 font-mono font-semibold text-violet-700">
                    {st.hsaScore150 ?? '—'}
                  </td>
                  <td className="py-2 px-4 font-mono font-semibold text-teal-700">
                    {st.vactScore1200 ?? '—'}
                  </td>
                  <td className="py-2 px-4">
                    <span
                      className={`px-2 py-0.5 rounded-full text-[11px] font-medium ${st.level.cls}`}
                    >
                      {st.level.label}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div className="bg-white rounded-2xl p-6 border border-slate-200/80 shadow-2xs space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h4 className="font-bold text-sm text-slate-900">Thống kê tham số từng câu hỏi</h4>
            <p className="text-[11px] text-slate-500 flex items-center gap-1 mt-0.5">
              <Info className="w-3.5 h-3.5 text-slate-400" />
              Nhấn vào một dòng câu hỏi để xem đường cong ICC và hàm thông tin tương ứng.
            </p>
          </div>

          <div className="inline-flex rounded-full bg-slate-100 p-0.5 text-xs font-medium">
            {[
              { key: 'all', label: `Tất cả (${itemStats.length})` },
              { key: 'good', label: `Đạt chuẩn (${summaryStats.goodCount})` },
              { key: 'review', label: `Nên tinh chỉnh (${summaryStats.reviewCount})` },
            ].map((tab) => (
              <button
                key={tab.key}
                type="button"
                onClick={() => setItemFilter(tab.key)}
                className={`px-3 py-1 rounded-full cursor-pointer transition ${
                  itemFilter === tab.key
                    ? 'bg-white text-slate-900 shadow-2xs font-semibold'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        <div className="max-h-72 overflow-y-auto rounded-xl border border-slate-200/80">
          <table className="w-full text-left text-xs border-collapse">
            <thead className="bg-slate-50 text-slate-600 font-semibold sticky top-0 z-10">
              <tr>
                <th className="py-2.5 px-4">Mã câu</th>
                <th className="py-2.5 px-4">Dạng câu hỏi</th>
                <th className="py-2.5 px-4">Tỷ lệ đúng (p)</th>
                <th className="py-2.5 px-4">Độ phân biệt (a)</th>
                <th className="py-2.5 px-4">Độ khó (b)</th>
                <th className="py-2.5 px-4">Đoán mò (c)</th>
                <th className="py-2.5 px-4">Đánh giá</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredItems.map((st) => (
                <tr
                  key={st.id}
                  onClick={() => setSelectedQIdx(st.originalIdx)}
                  className={`cursor-pointer transition ${
                    selectedQIdx === st.originalIdx
                      ? 'bg-violet-50/80 text-violet-950'
                      : 'hover:bg-slate-50'
                  }`}
                >
                  <td className="py-2 px-4 font-mono font-semibold">{st.id}</td>
                  <td className="py-2 px-4 text-slate-700">{st.typeLabel || 'Trắc nghiệm ABCD'}</td>
                  <td className="py-2 px-4 font-mono">
                    {(Number(st.pDifficulty) * 100).toFixed(0)}%
                  </td>
                  <td
                    className={`py-2 px-4 font-mono font-semibold ${
                      Number(st.aParam) < 0.65 ? 'text-amber-700' : 'text-teal-700'
                    }`}
                  >
                    {st.aParam}
                  </td>
                  <td className="py-2 px-4 font-mono">
                    {st.bParam}{' '}
                    <span className="text-[10px] text-slate-400">({st.eval.diffLabel})</span>
                  </td>
                  <td className="py-2 px-4 font-mono text-slate-500">{st.cParam ?? 0.25}</td>
                  <td className="py-2 px-4">
                    <span
                      className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-medium border ${st.eval.badgeClass}`}
                    >
                      {st.eval.needsReview ? (
                        <AlertTriangle className="w-3 h-3" />
                      ) : (
                        <CheckCircle2 className="w-3 h-3" />
                      )}
                      {st.eval.status}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}