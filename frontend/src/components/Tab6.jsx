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
  Cell,
} from 'recharts';
import {
  Play,
  Award,
  AlertTriangle,
  CheckCircle2,
  BarChart3,
  Target,
  Info,
  Building2,
  Layers,
  ChevronDown,
} from 'lucide-react';
import { simulateAndAnalyzeIRT } from '../core/assessmentCore';

const quantileSorted = (sorted, q) => {
  if (!sorted.length) return 0;
  const pos = (sorted.length - 1) * q;
  const base = Math.floor(pos);
  const rest = pos - base;
  return sorted[base + 1] !== undefined
    ? sorted[base] + rest * (sorted[base + 1] - sorted[base])
    : sorted[base];
};

const calcScoreSummary = (scores) => {
  if (!scores.length) {
    return { n: 0, mean: 0, median: 0, sd: 0, q1: 0, q3: 0, iqr: 0, below5Pct: 0, above8Pct: 0 };
  }
  const sorted = [...scores].sort((a, b) => a - b);
  const n = sorted.length;
  const mean = sorted.reduce((s, v) => s + v, 0) / n;
  const variance = sorted.reduce((s, v) => s + (v - mean) ** 2, 0) / Math.max(1, n - 1);
  const q1 = quantileSorted(sorted, 0.25);
  const median = quantileSorted(sorted, 0.5);
  const q3 = quantileSorted(sorted, 0.75);
  const below5 = sorted.filter((v) => v < 5.0).length;
  const above8 = sorted.filter((v) => v >= 8.0).length;
  return {
    n,
    mean,
    median,
    sd: Math.sqrt(variance),
    q1,
    q3,
    iqr: q3 - q1,
    below5Pct: Number(((below5 / n) * 100).toFixed(1)),
    above8Pct: Number(((above8 / n) * 100).toFixed(1)),
  };
};

const evaluateItemQuality = (a, b) => {
  if (!Number.isFinite(a) || !Number.isFinite(b)) {
    return { diffLabel: '', hasEstimate: false, needsReview: false, status: 'Chưa ước lượng', badgeClass: 'bg-slate-100 text-slate-600 border-slate-200' };
  }
  const needsReview = a < 0.3 || Math.abs(b) > 2.5;
  const isExcellent = a >= 1.35 && Math.abs(b) <= 2.0;
  const diffLabel = b < -0.5 ? 'Dễ' : b > 0.5 ? 'Khó' : 'Trung bình';
  return {
    diffLabel,
    hasEstimate: true,
    needsReview,
    status: needsReview ? 'Nên xem lại' : isExcellent ? 'Phân biệt rõ' : 'Qua sàng lọc',
    badgeClass: needsReview
      ? 'bg-amber-50 text-amber-800 border-amber-200'
      : isExcellent
      ? 'bg-teal-50 text-teal-800 border-teal-200'
      : 'bg-slate-100 text-slate-700 border-slate-200',
  };
};

const formatScore = new Intl.NumberFormat('vi-VN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

function StatisticsDetails({ title, children }) {
  const [expanded, setExpanded] = useState(false);
  return (
    <details className="group min-w-0 rounded-2xl border border-slate-200 bg-white shadow-sm"
      onToggle={(event) => setExpanded(event.currentTarget.open)}>
      <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between gap-3 rounded-2xl px-4 py-3 text-sm font-semibold text-slate-900 focus-visible:outline-2 focus-visible:outline-violet-600 sm:px-6 [&::-webkit-details-marker]:hidden">
        {title}
        <ChevronDown aria-hidden="true" className="size-4 shrink-0 text-violet-700 group-open:rotate-180" />
      </summary>
      {expanded && <div className="min-w-0 border-t border-slate-100">{children}</div>}
    </details>
  );
}

export default function Tab6({ isDemo, baseQuestions = [], irtData, setIrtData }) {
  const [selectedQIdx, setSelectedQIdx] = useState(0);
  const [itemFilter, setItemFilter] = useState('all');
  const [percentileGroup, setPercentileGroup] = useState('top10');
  const [selectedSession, setSelectedSession] = useState('all');
  const [binWidth, setBinWidth] = useState(1);
  const [referenceTheta, setReferenceTheta] = useState(0);

  const { itemStats, students: allStudents } = irtData;

  const sessionOptions = useMemo(() => {
    const set = new Set(allStudents.map((s, idx) => s.sessionId || `Đợt ${(idx % 3) + 1}`));
    return ['all', ...Array.from(set).sort()];
  }, [allStudents]);

  const students = useMemo(() => {
    if (selectedSession === 'all') return allStudents;
    return allStudents.filter(
      (s, idx) => (s.sessionId || `Đợt ${(idx % 3) + 1}`) === selectedSession
    );
  }, [allStudents, selectedSession]);

  const selectedStat = itemStats[selectedQIdx] || itemStats[0] || null;

  const stats = useMemo(() => {
    const rawScores = students.map((s) => Number(s.rawScore || 0));
    const desc = calcScoreSummary(rawScores);

    const tiers = [
      { key: 'weak', label: 'Yếu(<5.0)', count: 0, color: '#EF4444' },
      { key: 'avg', label: 'Trung bình (5.0–<6.5)', count: 0, color: '#F59E0B' },
      { key: 'good', label: 'Khá (6.5–<8.0)', count: 0, color: '#3B82F6' },
      { key: 'exc', label: 'Giỏi(≥8.0)', count: 0, color: '#10B981' },
    ];
    rawScores.forEach((sc) => {
      if (sc < 5.0) tiers[0].count += 1;
      else if (sc < 6.5) tiers[1].count += 1;
      else if (sc < 8.0) tiers[2].count += 1;
      else tiers[3].count += 1;
    });
    const tierData = tiers.map((t) => ({
      ...t,
      pct: desc.n ? Number(((t.count / desc.n) * 100).toFixed(1)) : 0,
    }));

    const scoreBins = Array.from({ length: 10 / binWidth }, (_, idx) => {
      const low = idx * binWidth;
      const high = low + binWidth;
      return { low, high, range: `${low}–${high}`, count: 0 };
    });
    for (const score of rawScores) {
      if (score >= 0 && score <= 10) scoreBins[Math.min(scoreBins.length - 1, Math.floor(score / binWidth))].count++;
    }
    const ability = students.map((student) => student.theta).filter(Number.isFinite);
    const abilitySummary = calcScoreSummary(ability);
    const abilityBins = ['< −2', '−2 đến < −1', '−1 đến < 0', '0 đến < 1', '1 đến < 2', '≥ 2']
      .map(label => ({ label, count: 0 }));
    for (const theta of ability) abilityBins[Math.max(0, Math.min(5, Math.floor(theta) + 3))].count++;

    // Thống kê liên phòng
    const roomMap = new Map();
    students.forEach((s) => {
      const rid = s.roomId || 'P01';
      if (!roomMap.has(rid)) roomMap.set(rid, []);
      roomMap.get(rid).push(Number(s.rawScore || 0));
    });
    const roomRows = Array.from(roomMap.entries())
      .map(([roomId, list]) => {
        const s = calcScoreSummary(list);
        return {
          roomId,
          label: `${roomId} (N=${s.n})`,
          n: s.n,
          mean: Number(s.mean.toFixed(2)),
          median: Number(s.median.toFixed(2)),
          sd: Number(s.sd.toFixed(2)),
          iqr: Number(s.iqr.toFixed(2)),
          below5Pct: s.below5Pct,
          above8Pct: s.above8Pct,
        };
      })
      .sort((a, b) => b.mean - a.mean);

    // Thống kê theo đợt (tính trên toàn bộ thí sinh để so sánh giữa các đợt)
    const sessionMap = new Map();
    allStudents.forEach((s, idx) => {
      const sid = s.sessionId || `Đợt ${(idx % 3) + 1}`;
      if (!sessionMap.has(sid)) sessionMap.set(sid, []);
      sessionMap.get(sid).push(Number(s.rawScore || 0));
    });
    const sessionRows = Array.from(sessionMap.entries())
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([sessionId, list]) => {
        const s = calcScoreSummary(list);
        return {
          sessionId,
          label: `${sessionId} (N=${s.n})`,
          n: s.n,
          mean: Number(s.mean.toFixed(2)),
          median: Number(s.median.toFixed(2)),
          sd: Number(s.sd.toFixed(2)),
          iqr: Number(s.iqr.toFixed(2)),
          below5Pct: s.below5Pct,
          above8Pct: s.above8Pct,
        };
      });

    // Tỉ lệ theo đúng các phiếu có phản hồi cho câu gốc trong đợt đang xem.
    const evaluatedItems = itemStats.map((st, originalIdx) => {
      let correctHits = 0;
      let totalAttempts = 0;
      for (const student of students) {
        const response = student.responses?.[originalIdx];
        if (response !== 0 && response !== 1 && typeof response !== 'boolean') continue;
        totalAttempts++;
        if (response) correctHits++;
      }
      return {
        ...st,
        originalIdx,
        correctHits,
        totalAttempts,
        pPct: totalAttempts ? Number((100 * correctHits / totalAttempts).toFixed(1)) : null,
        eval: evaluateItemQuality(st.aParam, st.bParam),
      };
    });
    const lowestItems = evaluatedItems
      .filter((item) => item.totalAttempts > 0)
      .sort((a, b) => a.correctHits / a.totalAttempts - b.correctHits / b.totalAttempts || a.originalIdx - b.originalIdx)
      .slice(0, 3);
    const reviewCount = evaluatedItems.filter((i) => i.eval.needsReview).length;
    const estimatedCount = evaluatedItems.filter((i) => i.eval.hasEstimate).length;

    return {
      desc,
      tierData,
      scoreBins,
      abilitySummary,
      abilityBins,
      roomRows,
      sessionRows,
      evaluatedItems,
      lowestItems,
      reviewCount,
      estimatedCount,
      goodCount: estimatedCount - reviewCount,
    };
  }, [students, allStudents, itemStats, binWidth]);

  const percentileData = useMemo(() => {
    const sorted = [...students].sort(
      (a, b) => Number(b.rawScore) - Number(a.rawScore) || Number(b.theta) - Number(a.theta)
    );
    const total = sorted.length;
    const firstRankByScore = new Map(sorted.map((st, i) => [st.rawScore, i]).reverse());
    const ranked = sorted.map((st, idx) => ({
      ...st,
      rank: idx + 1,
      percentile: total ? Math.max(1, Math.round(((total - firstRankByScore.get(st.rawScore)) / total) * 100)) : 0,
    }));

    const cut10 = Math.max(1, Math.ceil(total * 0.1));
    const cut25 = Math.max(1, Math.ceil(total * 0.25));
    const cut75 = Math.max(cut25, Math.floor(total * 0.75));

    const bands = [
      {
        key: 'top10',
        label: 'Tốp 10%',
        rangeDesc: 'Phân vị 90–100',
        rows: ranked.slice(0, cut10),
      },
      {
        key: 'top25',
        label: 'Tốp 25%',
        rangeDesc: 'Phân vị 75–100',
        rows: ranked.slice(0, cut25),
      },
      {
        key: 'mid50',
        label: 'Nhóm giữa 50%',
        rangeDesc: 'Phân vị 25–75',
        rows: ranked.slice(cut25, cut75),
      },
      {
        key: 'low25',
        label: '25% cuối',
        rangeDesc: 'Dưới mốc 25%',
        rows: ranked.slice(cut75),
      },
    ].map((b) => {
      const minScore = b.rows.length
        ? Math.min(...b.rows.map((r) => Number(r.rawScore))).toFixed(2)
        : '—';
      const maxScore = b.rows.length
        ? Math.max(...b.rows.map((r) => Number(r.rawScore))).toFixed(2)
        : '—';
      return { ...b, count: b.rows.length, minScore, maxScore };
    });

    const activeBand = bands.find((b) => b.key === percentileGroup) || bands[0];
    const ascending = sorted.map(st => Number(st.rawScore)).reverse();
    const cuts = [10, 25, 50, 75, 90].map(p => ({ p, score: quantileSorted(ascending, p / 100) }));
    return { bands, activeBand, cuts };
  }, [students, percentileGroup]);

  const curveData = useMemo(() => {
    if (!selectedStat || !irtData?.buildICCAndTIF) return [];
    return irtData.buildICCAndTIF(Number(selectedStat.aParam), Number(selectedStat.bParam), 0);
  }, [irtData, selectedStat]);

  const calibratedItems = itemStats.filter(item => Number.isFinite(item.aParam) && item.aParam > 0 && Number.isFinite(item.bParam));
  const testInformation = calibratedItems.reduce((sum, item) => {
    const probability = 1 / (1 + Math.exp(-item.aParam * (referenceTheta - item.bParam)));
    return sum + item.aParam ** 2 * probability * (1 - probability);
  }, 0);

  const filteredItems = useMemo(() => {
    return stats.evaluatedItems.filter((item) => {
      if (itemFilter === 'review') return item.eval.needsReview;
      if (itemFilter === 'good') return item.eval.hasEstimate && !item.eval.needsReview;
      return true;
    });
  }, [stats.evaluatedItems, itemFilter]);

  const handleRunSimulation = (size) => {
    const questions = baseQuestions.length ? baseQuestions : itemStats;
    setIrtData?.(simulateAndAnalyzeIRT(size, questions));
    setSelectedQIdx(0);
    setSelectedSession('all');
  };

  if (!allStudents.length) {
    return (
      <div className="bg-white rounded-2xl p-6 space-y-4 text-sm">
        <p>Chưa có kết quả cho đề này. Mở Dữ liệu và chọn Tải bảng điểm để chấm bài.</p>
        {isDemo && <button type="button" onClick={() => handleRunSimulation(2000)}
          className="rounded-full bg-violet-600 px-4 py-2 text-white">Mô phỏng 2.000 lượt</button>}
      </div>
    );
  }

  return (
    <div className="min-w-0 space-y-4 leading-relaxed sm:space-y-6">
      {/* KHỐI 1: TỔNG QUAN ĐIỂM SỐ */}
      <section className="min-w-0 space-y-4 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <span className="px-2.5 py-0.5 rounded-full bg-violet-50 text-violet-700 border border-violet-200/80 text-xs font-medium">
              {irtData.imported ? 'Thống kê điểm đã nhập' : 'Thống kê điểm mô phỏng'}
            </span>
            <h3 className="text-base font-bold text-slate-900 mt-1.5">
              Tổng hợp kết quả {stats.desc.n.toLocaleString('vi-VN')} thí sinh (thang điểm 10)
            </h3>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <select
              aria-label="Lọc thống kê theo đợt thi"
              value={selectedSession}
              onChange={(e) => setSelectedSession(e.target.value)}
              className="min-h-11 max-w-full rounded-xl border border-slate-200 bg-slate-50 px-3 text-base font-medium text-slate-800 sm:text-sm"
            >
              {sessionOptions.map((opt) => (
                <option key={opt} value={opt}>
                  {opt === 'all' ? 'Tất cả các đợt' : opt}
                </option>
              ))}
            </select>

            {isDemo && <button
              type="button"
              onClick={() => handleRunSimulation(2000)}
              className="inline-flex min-h-11 items-center gap-1.5 px-4 py-2 rounded-xl bg-violet-600 hover:bg-violet-700 text-white text-xs font-semibold cursor-pointer transition"
            >
              <Play className="w-3.5 h-3.5" />
              <span>Mô phỏng 2.000 lượt</span>
            </button>}
          </div>
        </div>

        <div className="grid min-w-0 gap-3 lg:grid-cols-3">
          <div className="rounded-2xl bg-violet-50 p-4">
            <h4 className="text-sm font-semibold text-violet-950">Điểm trung bình</h4>
            <p className="mt-1 text-4xl font-bold tabular-nums text-violet-900">
              {formatScore.format(stats.desc.mean)} <span className="text-base font-medium">/ 10</span>
            </p>
            <p className="mt-1 text-sm text-violet-900">{stats.desc.n.toLocaleString('vi-VN')} thí sinh</p>
          </div>
          <div className="min-w-0 rounded-2xl border border-slate-200 p-4 lg:col-span-2 lg:row-span-2">
            <h4 className="flex items-center gap-2 text-sm font-semibold text-slate-900">
              <BarChart3 aria-hidden="true" className="size-4 text-violet-700" /> Phổ điểm
            </h4>
            <label className="mt-2 flex flex-wrap items-center gap-2 text-sm text-slate-700">
              Bước chia phổ điểm
              <select className="min-h-11 rounded-lg border border-slate-200 px-2" value={binWidth} onChange={event => setBinWidth(Number(event.target.value))}>
                <option value={0.5}>0,5 điểm</option><option value={1}>1 điểm</option><option value={2}>2 điểm</option>
              </select>
            </label>
            <div className="mt-2 h-44 min-w-0 sm:h-56" aria-label="Biểu đồ phổ điểm">
              <ResponsiveContainer width="100%" height="100%" minWidth={0}>
                <BarChart data={stats.scoreBins} margin={{ top: 8, right: 4, bottom: 0, left: 0 }}>
                  <CartesianGrid vertical={false} strokeDasharray="3 3" stroke="#E2E8F0" />
                  <XAxis dataKey="range" tick={{ fontSize: 10 }} minTickGap={2} tickLine={false} />
                  <YAxis tick={{ fontSize: 10 }} allowDecimals={false} width={34} tickLine={false} />
                  <Tooltip />
                  <Bar dataKey="count" name="Số thí sinh" fill="#6D28D9" radius={[4, 4, 0, 0]} isAnimationActive={false} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
          <div className="min-w-0 rounded-2xl border border-slate-200 p-4">
            <h4 className="text-sm font-semibold text-slate-900">Câu có tỉ lệ đúng thấp nhất</h4>
            {stats.lowestItems.length ? (
              <ul className="mt-2 divide-y divide-slate-100">
                {stats.lowestItems.map((item) => (
                  <li key={item.originalIdx} className="flex items-center justify-between gap-3 py-2 text-sm">
                    <span className="min-w-0 break-words font-medium">Câu {item.originalIdx + 1}</span>
                    <span className="shrink-0 text-right tabular-nums">
                      <strong className="text-amber-800">{item.pPct.toLocaleString('vi-VN')}%</strong>
                      <span className="ml-1 text-xs text-slate-600">({item.correctHits}/{item.totalAttempts})</span>
                    </span>
                  </li>
                ))}
              </ul>
            ) : <p className="mt-2 text-sm text-slate-600">Cần phiếu trả lời theo từng câu để tính tỉ lệ đúng.</p>}
          </div>
        </div>
      </section>

      <StatisticsDetails title="Chỉ số và bảng phổ điểm">
        <div className="min-w-0 space-y-4 p-4 sm:p-6">
          <div className="grid grid-cols-2 gap-3 text-xs sm:grid-cols-4">
          <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/80">
            <div className="text-slate-500">Điểm ở giữa (trung vị)</div>
            <div className="text-lg font-bold font-mono text-teal-700 mt-0.5">
              {stats.desc.median.toFixed(2)}
            </div>
          </div>
          <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/80">
            <div className="text-slate-500">Mức phân tán quanh trung bình (SD)</div>
            <div className="text-lg font-bold font-mono text-slate-900 mt-0.5">
              {stats.desc.sd.toFixed(2)}
            </div>
          </div>
          <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/80">
            <div className="text-slate-500">Độ rộng của nửa số điểm ở giữa (IQR)</div>
            <div className="text-lg font-bold font-mono text-slate-900 mt-0.5">
              {stats.desc.iqr.toFixed(2)}
            </div>
          </div>
          <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/80">
            <div className="text-slate-500">Câu qua sàng lọc trong số đã ước lượng</div>
            <div className="text-lg font-bold font-mono text-teal-700 mt-0.5">
              {stats.estimatedCount ? `${stats.goodCount}/${stats.estimatedCount}` : '—'}
            </div>
          </div>
        </div>

        <p className="text-xs text-slate-600">
          Trung vị là điểm ở giữa khi xếp điểm theo thứ tự. Độ lệch chuẩn càng lớn thì điểm càng phân tán. IQR là khoảng cách giữa mốc 25% và mốc 75% của dãy điểm.
        </p>

          <div className="grid min-w-0 gap-4 lg:grid-cols-2">
            <div className="overflow-x-auto rounded-xl border border-slate-200" role="region" tabIndex={0} aria-label="Bảng phổ điểm theo khoảng">
              <table className="w-full text-left text-sm">
                <thead className="bg-slate-50"><tr><th className="p-2">Khoảng điểm</th><th className="p-2">Số thí sinh</th></tr></thead>
                <tbody className="divide-y divide-slate-100">
                  {stats.scoreBins.map((bin) => (
                    <tr key={bin.range}><td className="p-2">{bin.high === 10 ? `${bin.low}–10 (gồm 10)` : `${bin.low} đến dưới ${bin.high}`}</td><td className="p-2 tabular-nums">{bin.count}</td></tr>
                  ))}
                </tbody>
              </table>
            </div>
          <div>
            <h4 className="font-bold text-xs text-slate-900 mb-2">Phân loại học lực (%)</h4>
            <div className="h-52">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={stats.tierData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#F1F5F9" />
                  <XAxis dataKey="label" tick={{ fontSize: 9.5 }} />
                  <YAxis domain={[0, 100]} unit="%" tick={{ fontSize: 10 }} />
                  <Tooltip formatter={(val, _, item) => [`${val}% (${item.payload.count} TS)`, 'Tỷ lệ']} />
                  <Bar dataKey="pct" name="Tỷ lệ (%)" radius={[5, 5, 0, 0]}>
                    {stats.tierData.map((entry) => (
                      <Cell key={entry.key} fill={entry.color} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      </div>
      </StatisticsDetails>

      {/* KHỐI 2: THỐNG KÊ LIÊN PHÒNG */}
      <StatisticsDetails title="So sánh theo phòng thi">
        <div className="min-w-0 space-y-4 p-4 sm:p-6">
        <h4 className="font-bold text-sm text-slate-900 flex items-center gap-1.5">
          <Building2 className="w-4 h-4 text-violet-600" />
          <span>Thống kê ({stats.roomRows.length} phòng thi)</span>
        </h4>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          <div className="lg:col-span-5 h-56">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={stats.roomRows}>
                <CartesianGrid strokeDasharray="3 3" stroke="#F1F5F9" />
                <XAxis dataKey="label" tick={{ fontSize: 9.5 }} />
                <YAxis domain={[0, 10]} tick={{ fontSize: 10 }} />
                <Tooltip />
                <Bar dataKey="mean" name="Điểm TB" fill="#0F4C81" radius={[5, 5, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>

          <div className="lg:col-span-7 overflow-x-auto rounded-xl border border-slate-200/80">
            <table className="w-full text-left text-xs border-collapse">
              <thead className="bg-slate-50 text-slate-600 font-semibold">
                <tr>
                  <th className="py-2.5 px-3">Phòng</th>
                  <th className="py-2.5 px-3">Sĩ số (N)</th>
                  <th className="py-2.5 px-3">Trung bình</th>
                  <th className="py-2.5 px-3">Trung vị</th>
                  <th className="py-2.5 px-3">Độ lệch chuẩn</th>
                  <th className="py-2.5 px-3">Độ rộng nửa giữa</th>
                  <th className="py-2.5 px-3">&lt; 5.0</th>
                  <th className="py-2.5 px-3">≥ 8.0</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 font-mono">
                {stats.roomRows.map((r) => (
                  <tr key={r.roomId} className="hover:bg-slate-50">
                    <td className="py-2 px-3 font-semibold text-slate-900">{r.roomId}</td>
                    <td className="py-2 px-3">{r.n}</td>
                    <td className="py-2 px-3 font-semibold text-violet-700">{r.mean.toFixed(2)}</td>
                    <td className="py-2 px-3 text-teal-700">{r.median.toFixed(2)}</td>
                    <td className="py-2 px-3">{r.sd.toFixed(2)}</td>
                    <td className="py-2 px-3">{r.iqr.toFixed(2)}</td>
                    <td className="py-2 px-3 text-rose-600">{r.below5Pct}%</td>
                    <td className="py-2 px-3 text-emerald-700">{r.above8Pct}%</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
      </StatisticsDetails>

      {/* KHỐI 3: THỐNG KÊ THEO ĐỢT */}
      <StatisticsDetails title="So sánh theo đợt thi">
        <div className="min-w-0 space-y-4 p-4 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h4 className="font-bold text-sm text-slate-900 flex items-center gap-1.5">
            <Layers className="w-4 h-4 text-teal-600" />
            <span>Thống kê theo đợt ({stats.sessionRows.length} đợt thi)</span>
          </h4>
          <span className="text-[11px] text-slate-500">
            Nhấn vào một dòng đợt thi để lọc toàn bộ bảng phía trên theo đợt đó.
          </span>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          <div className="lg:col-span-5 h-52">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={stats.sessionRows}>
                <CartesianGrid strokeDasharray="3 3" stroke="#F1F5F9" />
                <XAxis dataKey="label" tick={{ fontSize: 10 }} />
                <YAxis domain={[0, 10]} tick={{ fontSize: 10 }} />
                <Tooltip />
                <Bar dataKey="mean" name="Điểm TB" fill="#0D9488" radius={[5, 5, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>

          <div className="lg:col-span-7 overflow-x-auto rounded-xl border border-slate-200/80">
            <table className="w-full text-left text-xs border-collapse">
              <thead className="bg-slate-50 text-slate-600 font-semibold">
                <tr>
                  <th className="py-2.5 px-3">Đợt thi</th>
                  <th className="py-2.5 px-3">Số lượt (N)</th>
                  <th className="py-2.5 px-3">Trung bình</th>
                  <th className="py-2.5 px-3">Trung vị</th>
                  <th className="py-2.5 px-3">Độ lệch chuẩn</th>
                  <th className="py-2.5 px-3">Độ rộng nửa giữa</th>
                  <th className="py-2.5 px-3">&lt; 5.0</th>
                  <th className="py-2.5 px-3">≥ 8.0</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 font-mono">
                {stats.sessionRows.map((s) => {
                  const isActive = selectedSession === s.sessionId;
                  return (
                    <tr
                      key={s.sessionId}
                      onClick={() =>
                        setSelectedSession(isActive ? 'all' : s.sessionId)
                      }
                      className={`cursor-pointer transition ${
                        isActive ? 'bg-teal-50/90 text-teal-950' : 'hover:bg-slate-50'
                      }`}
                    >
                      <td className="py-2 px-3 font-sans font-semibold text-slate-900">
                        {s.sessionId}
                      </td>
                      <td className="py-2 px-3">{s.n}</td>
                      <td className="py-2 px-3 font-semibold text-violet-700">{s.mean.toFixed(2)}</td>
                      <td className="py-2 px-3 text-teal-700">{s.median.toFixed(2)}</td>
                      <td className="py-2 px-3">{s.sd.toFixed(2)}</td>
                      <td className="py-2 px-3">{s.iqr.toFixed(2)}</td>
                      <td className="py-2 px-3 text-rose-600">{s.below5Pct}%</td>
                      <td className="py-2 px-3 text-emerald-700">{s.above8Pct}%</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      </div>
      </StatisticsDetails>

      {/* KHỐI 4: THỐNG KÊ THEO CÂU HỎI (CTT & 2PL-IRT CƠ BẢN) */}
      <StatisticsDetails title="Chi tiết từng câu hỏi và IRT">
        <div className="min-w-0 space-y-4 p-4 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h4 className="font-bold text-sm text-slate-900 flex items-center gap-1.5">
              <Target className="w-4 h-4 text-violet-600" />
              <span>Thống kê theo câu hỏi</span>
            </h4>
            <p className="text-[11px] text-slate-500 flex items-center gap-1 mt-0.5">
              <Info className="w-3.5 h-3.5 text-slate-400" />
              Chọn một câu để xem biểu đồ. Độ khó (b) là mức năng lực cần để có 50% cơ hội trả lời đúng theo mô hình. Độ phân biệt (a) càng lớn thì xác suất làm đúng càng thay đổi nhanh quanh mức đó.
            </p>
            <p className="text-[11px] text-slate-500 mt-1">
              Hệ thống gợi ý xem lại câu có độ phân biệt dưới 0,3 hoặc độ khó ngoài khoảng −2,5 đến 2,5.
            </p>
          </div>

          <div className="flex flex-wrap rounded-xl bg-slate-100 p-1 text-xs font-medium">
            {[
              { key: 'all', label: `Tất cả (${itemStats.length})` },
              { key: 'good', label: `Qua sàng lọc (${stats.goodCount})` },
              { key: 'review', label: `Nên xem lại (${stats.reviewCount})` },
            ].map((tab) => (
              <button
                key={tab.key}
                type="button"
                onClick={() => setItemFilter(tab.key)}
                className={`min-h-10 px-3 py-1 rounded-lg cursor-pointer transition ${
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

        <div className="h-44">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={filteredItems}>
              <CartesianGrid strokeDasharray="3 3" stroke="#F1F5F9" />
              <XAxis dataKey="id" tick={{ fontSize: 10 }} />
              <YAxis domain={[0, 100]} unit="%" tick={{ fontSize: 10 }} />
              <Tooltip
                formatter={(val, _, item) => [
                  `${val}% (${item.payload.correctHits}/${item.payload.totalAttempts} lượt đúng)`,
                  'Tỷ lệ đúng',
                ]}
              />
              <Bar dataKey="pPct" name="Tỷ lệ đúng (%)" fill="#7C3AED" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          <div className="lg:col-span-7 min-w-0 max-h-72 overflow-auto rounded-xl border border-slate-200/80">
            <table className="w-full text-left text-xs border-collapse">
              <thead className="bg-slate-50 text-slate-600 font-semibold sticky top-0 z-10">
                <tr>
                  <th className="py-2.5 px-3">Mã câu</th>
                  <th className="py-2.5 px-3">Đúng / Tổng</th>
                  <th className="py-2.5 px-3">Tỷ lệ (p)</th>
                  <th className="py-2.5 px-3">D₂₇%</th>
                  <th className="py-2.5 px-3">Độ phân biệt (a)</th>
                  <th className="py-2.5 px-3">Độ khó (b)</th>
                  <th className="py-2.5 px-3">Đánh giá</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredItems.map((st) => (
                  <tr
                    key={st.id}
                    className={`cursor-pointer transition ${
                      selectedQIdx === st.originalIdx
                        ? 'bg-violet-50/80 text-violet-950'
                        : 'hover:bg-slate-50'
                    }`}
                  >
                    <td className="px-3 font-mono font-semibold">
                      <button type="button" className="min-h-11 text-violet-800 underline underline-offset-2"
                        aria-pressed={selectedQIdx === st.originalIdx} onClick={() => setSelectedQIdx(st.originalIdx)}>{st.id}</button>
                    </td>
                    <td className="py-2 px-3 font-mono text-slate-600">
                      {st.totalAttempts ? `${st.correctHits}/${st.totalAttempts}` : '—'}
                    </td>
                    <td className="py-2 px-3 font-mono">{st.pPct === null ? '—' : `${st.pPct}%`}</td>
                    <td className="py-2 px-3 font-mono font-semibold text-violet-700">
                      {st.dDiscrimination !== undefined ? Number(st.dDiscrimination).toFixed(2) : '—'}
                    </td>
                    <td
                      className={`py-2 px-3 font-mono font-semibold ${
                        Number(st.aParam) < 0.3 ? 'text-amber-700' : 'text-teal-700'
                      }`}
                    >
                      {st.aParam?.toFixed(3) ?? '—'}
                    </td>
                    <td className="py-2 px-3 font-mono">
                      {st.bParam?.toFixed(3) ?? '—'}{' '}
                      {st.eval.diffLabel && <span className="text-[10px] text-slate-400">({st.eval.diffLabel})</span>}
                    </td>
                    <td className="py-2 px-3">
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

          {curveData.length > 0 ? <div className="lg:col-span-5 grid grid-cols-1 gap-4">
            <div className="p-3.5 rounded-xl bg-slate-50/70 border border-slate-200/80">
              <div className="text-xs font-bold text-slate-900 mb-1">
                Xác suất trả lời đúng theo năng lực · {selectedStat?.id || '—'}
              </div>
              <div className="h-32">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={curveData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                    <XAxis dataKey="theta" tick={{ fontSize: 10 }} />
                    <YAxis domain={[0, 100]} unit="%" tick={{ fontSize: 10 }} />
                    <Tooltip />
                    <ReferenceLine y={50} stroke="#94A3B8" strokeDasharray="3 3" />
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

            <div className="p-3.5 rounded-xl bg-slate-50/70 border border-slate-200/80">
              <div className="text-xs font-bold text-slate-900 mb-1">Độ chính xác của đề theo năng lực (TIF)</div>
              <div className="h-32">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={curveData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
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
          </div> : <p className="lg:col-span-5 text-sm text-slate-600">{irtData.irtReason || 'Chưa đủ dữ liệu để vẽ biểu đồ theo năng lực.'}</p>}
        </div>
      </div>
      </StatisticsDetails>

      <StatisticsDetails title="Đánh giá năng lực theo IRT 2PL">
        <div className="space-y-4 p-4 sm:p-6">
          {stats.abilitySummary.n ? <>
            <p className="text-sm text-slate-700">{stats.abilitySummary.n}/{stats.desc.n} thí sinh có θ. Trung vị θ {formatScore.format(stats.abilitySummary.median)}. Khoảng giữa 50% từ {formatScore.format(stats.abilitySummary.q1)} đến {formatScore.format(stats.abilitySummary.q3)}.</p>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-6">
              {stats.abilityBins.map(bin => <div key={bin.label} className="rounded-xl bg-violet-50 p-3 text-sm"><p>θ {bin.label}</p><strong className="tabular-nums">{bin.count} thí sinh</strong></div>)}
            </div>
          </> : <p className="text-sm text-slate-600">{irtData.irtReason || 'Chưa có ước lượng năng lực θ cho nhóm đang xem.'}</p>}
          {calibratedItems.length > 0 && <div className="rounded-xl bg-slate-50 p-3">
            <label className="block text-sm font-medium">Mức năng lực để xem độ chính xác · θ = {formatScore.format(referenceTheta)}
              <input type="range" className="block min-h-11 w-full accent-violet-700" min={-3} max={3} step={0.1}
                value={referenceTheta} onChange={event => setReferenceTheta(Number(event.target.value))} />
            </label>
            <p className="text-sm text-slate-700">Thông tin từ {calibratedItems.length} câu có tham số là <strong>{formatScore.format(testInformation)}</strong>. Sai số chuẩn xấp xỉ <strong>{testInformation > 0 ? formatScore.format(1 / Math.sqrt(testInformation)) : '—'}</strong>.</p>
          </div>}
          <p className="text-sm text-slate-600">θ nằm trên thang của mô hình đang dùng. Chỉ so giữa các nhóm khi dùng chung hiệu chuẩn. Trong 2PL, a là độ phân biệt, b là mức θ tương ứng xác suất đúng 50%. Đường thông tin đề ở mục chi tiết từng câu cho biết đề đo chính xác hơn ở vùng θ nào.</p>
        </div>
      </StatisticsDetails>

      {/* KHỐI 5: BẢNG TỐP PHÂN VỊ THÍ SINH */}
      <StatisticsDetails title="Xếp hạng và phân vị thí sinh">
        <div className="min-w-0 space-y-4 p-4 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h4 className="font-bold text-sm text-slate-900 flex items-center gap-1.5">
            <Award className="w-4 h-4 text-violet-600" />
            <span>Vị trí của thí sinh trong nhóm điểm</span>
          </h4>
        </div>

        <div className="grid grid-cols-2 gap-2 sm:grid-cols-5">
          {percentileData.cuts.map(cut => <div key={cut.p} className="rounded-xl bg-violet-50 p-3 text-sm">P{cut.p}<strong className="block tabular-nums">{formatScore.format(cut.score)}</strong></div>)}
        </div>
        <p className="text-xs text-slate-600">Các mốc điểm được nội suy từ dãy điểm của đợt đang xem. Cột P trong bảng cho biết tỉ lệ phần trăm thí sinh đạt điểm thấp hơn hoặc bằng điểm đó, làm tròn đến số nguyên.</p>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
          {percentileData.bands.map((b) => {
            const active = b.key === percentileData.activeBand.key;
            return (
              <button
                key={b.key}
                type="button"
                onClick={() => setPercentileGroup(b.key)}
                className={`p-3.5 rounded-xl border text-left transition cursor-pointer ${
                  active
                    ? 'bg-violet-50 border-violet-500 text-slate-900 shadow-2xs'
                    : 'bg-slate-50 hover:bg-white border-slate-200/80 text-slate-700'
                }`}
              >
                <div className="font-bold text-slate-900">{b.label}</div>
                <div className="text-[11px] text-slate-500">{b.rangeDesc}</div>
                <div className="mt-1.5 font-mono font-semibold text-violet-700">
                  {b.count} thí sinh • {b.minScore}–{b.maxScore} đ
                </div>
              </button>
            );
          })}
        </div>

        <div className="min-w-0 max-h-72 overflow-auto rounded-xl border border-slate-200/80">
          <table className="w-full text-left text-xs border-collapse">
            <thead className="bg-slate-50 text-slate-600 font-semibold sticky top-0">
              <tr>
                <th className="py-2.5 px-4">Hạng</th>
                <th className="py-2.5 px-4">SBD</th>
                <th className="py-2.5 px-4">Họ và tên</th>
                <th className="py-2.5 px-4">Phòng</th>
                <th className="py-2.5 px-4">Đợt</th>
                <th className="py-2.5 px-4">Số câu đúng</th>
                <th className="py-2.5 px-4">Điểm</th>
                <th className="py-2.5 px-4">Năng lực ước lượng (θ)</th>
                <th className="py-2.5 px-4">Phân vị</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {percentileData.activeBand.rows.slice(0, 30).map((st) => (
                <tr key={`${st.studentId}-${st.rank}`} className="hover:bg-slate-50">
                  <td className="py-2 px-4 font-mono text-slate-500">#{st.rank}</td>
                  <td className="py-2 px-4 font-mono font-semibold text-slate-900">
                    {st.studentId}
                  </td>
                  <td className="py-2 px-4 text-slate-800">{st.fullName}</td>
                  <td className="py-2 px-4 font-mono text-slate-600">{st.roomId || 'P01'}</td>
                  <td className="py-2 px-4 text-slate-600">{st.sessionId || 'Đợt 1'}</td>
                  <td className="py-2 px-4 font-mono">
                    {itemStats.length ? st.correctCount + '/' + itemStats.length : '—'}
                  </td>
                  <td className="py-2 px-4 font-mono font-semibold text-violet-700">
                    {Number(st.rawScore).toFixed(2)}
                  </td>
                  <td className="py-2 px-4 font-mono text-slate-700">
                    {Number.isFinite(st.theta) ? st.theta.toFixed(3) : '—'}
                  </td>
                  <td className="py-2 px-4 font-mono font-semibold text-teal-700">
                    P{st.percentile}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
      </StatisticsDetails>

    </div>
  );
}
