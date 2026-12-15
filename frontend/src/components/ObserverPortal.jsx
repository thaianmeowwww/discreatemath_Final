import React, { useMemo, useState } from 'react';
import { Printer } from 'lucide-react';
import {
  Area, AreaChart, Bar, BarChart, CartesianGrid, Legend,
  ResponsiveContainer, Tooltip, XAxis, YAxis,
} from 'recharts';
import { permutationCodeBounds } from '../core/assessmentCore';
import { printTransparencyReportPDF } from '../utils/examExporter';

const capacityCurve = permutationCodeBounds(10)
  .filter(row => row.d === row.q - 1)
  .map(row => ({ ...row, label: row.q + ' câu' }));

const scoreBins = [
  ['0–<4', 0, 4], ['4–<5,5', 4, 5.5], ['5,5–<7', 5.5, 7],
  ['7–<8,5', 7, 8.5], ['8,5–10', 8.5, 10.01],
];

export default function ObserverPortal({
  seatingData = {}, examData = {}, irtData = {}, roomName,
  subjectName, examTitle, onOpenExam, onOpenSeating,
}) {
  const [exportError, setExportError] = useState('');
  const totalQuestions = examData.pending ? 0 : examData.codes?.[0]?.items?.length ?? 0;
  const hasExam = totalQuestions > 0;
  const hasPlan = hasExam && !seatingData.error && seatingData.activeCount > 0;
  const conflictRate = hasPlan && seatingData.totalEdges > 0 ? seatingData.acr : null;
  const minDiff = !examData.pending && examData.codes?.length > 1 ? examData.actualMinDist : null;
  const planStatus = !hasExam ? 'Chưa tạo đề' : seatingData.error || (
    seatingData.unseated > 0 ? 'Thiếu chỗ cho ' + seatingData.unseated + ' thí sinh' : 'Đã có sơ đồ');
  const optimality = !hasPlan ? '—' : seatingData.isOptimalCertified ? 'Đã chứng nhận' : 'Chưa chứng nhận';

  const scores = useMemo(() => (irtData.students ?? [])
    .map(student => student.rawScore)
    .filter(score => Number.isFinite(score) && score >= 0 && score <= 10), [irtData.students]);
  const distribution = scoreBins.map(([range, min, max]) => ({
    range, count: scores.filter(score => score >= min && score < max).length,
  }));
  const avgScore = scores.length ? (scores.reduce((sum, value) => sum + value, 0) / scores.length).toFixed(2) : null;

  const metrics = [
    ['Trạng thái xếp chỗ', planStatus],
    ['Tỷ lệ cặp ghế xung đột cùng mã', conflictRate == null ? '—' : conflictRate + '%'],
    ['Số vị trí khác nhau ít nhất giữa hai mã', minDiff == null ? '—' : minDiff + '/' + totalQuestions + ' câu'],
    ['Tối ưu về số mã dùng', optimality],
  ];

  function exportReport() {
    const exported = printTransparencyReportPDF({
      examTitle, subjectName, roomName, metrics, totalStudents: scores.length,
      avgScore, distribution: scores.length ? distribution : [],
    });
    setExportError(exported ? '' : 'Trình duyệt đang chặn cửa sổ in. Hãy cho phép cửa sổ bật lên rồi thử lại.');
  }

  return (
    <div className="space-y-5">
      <section className="rounded-2xl border border-slate-200 bg-white p-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h3 className="text-xl font-bold text-slate-900">Giám sát kỳ thi</h3>
            <p className="mt-1 text-sm text-slate-600">Sơ đồ đang xem · {roomName}</p>
          </div>
          <button type="button" onClick={exportReport} disabled={!hasExam && !scores.length}
            className="inline-flex items-center gap-2 rounded-full bg-violet-700 px-4 py-2 text-sm font-semibold text-white disabled:opacity-50">
            <Printer className="h-4 w-4" /> Xuất báo cáo
          </button>
        </div>
        {exportError && <p role="alert" className="mt-3 text-sm text-red-700">{exportError}</p>}
        {!hasExam && <p className="mt-3 text-sm text-slate-600">Tạo bộ đề để xem chỉ số mã đề và xếp chỗ.</p>}
        {hasExam && seatingData.error && <p role="status" className="mt-3 text-sm text-amber-900">{seatingData.error}</p>}
        {(!hasExam || seatingData.error || seatingData.unseated > 0) &&
          <button type="button" onClick={hasExam ? onOpenSeating : onOpenExam}
            className="mt-2 text-sm font-semibold text-violet-800 underline">
            {hasExam ? 'Mở sơ đồ ghế' : 'Chuẩn bị đề thi'}
          </button>}
      </section>

      <dl className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {metrics.map(([label, value]) => (
          <div key={label} className="rounded-xl border border-slate-200 bg-white p-4">
            <dt className="text-sm text-slate-600">{label}</dt>
            <dd className="mt-2 font-semibold text-slate-900">{value}</dd>
          </div>
        ))}
      </dl>

      <div className="grid gap-5 lg:grid-cols-2">
        <section className="min-w-0 rounded-2xl border border-slate-200 bg-white p-5">
          <h4 className="font-bold">Giới hạn lý thuyết về số mã đề</h4>
          <p className="text-sm text-slate-600">Xét khoảng cách yêu cầu bằng số câu trừ một.</p>
          <div className="mt-4 h-60">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={capacityCurve}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} />
                <XAxis dataKey="label" tick={{ fontSize: 11 }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                <Tooltip /><Legend />
                <Area dataKey="singletonUpper" name="Tối đa theo Singleton" stroke="#7c3aed" fill="#ede9fe" />
                <Area dataKey="gvLower" name="Bảo đảm có ít nhất (GV)" stroke="#047857" fill="#d1fae5" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </section>

        <section className="min-w-0 rounded-2xl border border-slate-200 bg-white p-5">
          <h4 className="font-bold">Phổ điểm của dữ liệu đã nạp</h4>
          {scores.length ? <>
            <p className="text-sm text-slate-600">{scores.length} thí sinh · Trung bình {avgScore}/10</p>
            <div className="mt-4 h-60">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={distribution}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} />
                  <XAxis dataKey="range" tick={{ fontSize: 11 }} />
                  <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                  <Tooltip />
                  <Bar dataKey="count" name="Số thí sinh" fill="#7c3aed" maxBarSize={42} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </> : <p className="mt-3 text-sm text-slate-600">Chưa có điểm. Mở Dữ liệu → Tải bảng điểm để xem phổ điểm.</p>}
        </section>
      </div>
    </div>
  );
}
