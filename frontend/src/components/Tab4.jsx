// src/components/Tab4.jsx
import React, { useState } from 'react';
import { ShieldCheck, RotateCcw, Download, ArrowRight, Printer } from 'lucide-react';
import { printSeatingPosterPDF } from '../utils/examExporter';
import { encodeCsv } from '../utils/csv';

const CODE_PALETTE = [
  'bg-violet-50 border-violet-300 text-violet-950',
  'bg-teal-50 border-teal-300 text-teal-950',
  'bg-sky-50 border-sky-300 text-sky-950',
  'bg-indigo-50 border-indigo-300 text-indigo-950',
  'bg-emerald-50 border-emerald-300 text-emerald-950',
  'bg-cyan-50 border-cyan-300 text-cyan-950',
  'bg-amber-50 border-amber-300 text-amber-950',
  'bg-rose-50 border-rose-300 text-rose-950',
  'bg-purple-50 border-purple-300 text-purple-950',
];

export default function Tab4({
  rows = 4,
  setRows,
  cols = 6,
  setCols,
  radius = 1,
  setRadius,
  broken = new Set(),
  setBroken,
  onResetRoom,
  seatingData = {},
  roomName = 'Phòng thi 101',
  suspectedIds = [],
  onProceedBenchmark,
}) {
  const [hoveredSeat, setHoveredSeat] = useState(null);
  const [seatSelection, setSelectedSeat] = useState(null);
  const [selectedRow, selectedCol] = seatSelection?.split('-').map(Number) ?? [];
  const selectedSeat = selectedRow < rows && selectedCol < cols ? seatSelection : null;
  const inspectedSeat = hoveredSeat ?? selectedSeat;

  const brokenSet = broken instanceof Set ? broken : new Set(broken || []);
  const suspectedSet = suspectedIds instanceof Set ? suspectedIds : new Set(suspectedIds || []);
  const roster = Array.isArray(seatingData?.roster) ? seatingData.roster : [];
  const colorsMap = seatingData?.colors || {};
  const colorCounts = seatingData?.colorCounts || {};
  const incomplete = !!seatingData.error || seatingData.unseated > 0;

  const toggleBroken = (key) => {
    const next = new Set(brokenSet);
    if (next.has(key)) next.delete(key);
    else next.add(key);
    setBroken?.(next);
  };

  const isNeighborChebyshev = (r, c) => {
    if (!inspectedSeat || brokenSet.has(inspectedSeat)) return false;
    const [hr, hc] = inspectedSeat.split('-').map(Number);
    if (hr === r && hc === c) return false;
    return Math.max(Math.abs(hr - r), Math.abs(hc - c)) <= radius;
  };

  const handleExportRoomCSV = () => {
    const csv = encodeCsv([['STT', 'SBD', 'HoTen', 'ViTriGhe', 'MaDe'],
      ...roster.map(r => [r.stt, r.studentId, r.fullName, r.seatLabel, r.codeName])]);
    const blob = new Blob(['\uFEFF', csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `DanhSach_DanPhong_${roomName.replace(/\s+/g, '_')}_r${radius}.csv`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 30000);
  };

  const rosterMap = {};
  roster.forEach((r) => {
    rosterMap[r.seatKey] = r;
  });

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 leading-relaxed">
      <div className="lg:col-span-8 min-w-0 bg-white rounded-2xl p-3 sm:p-6 border border-slate-200/80 shadow-2xs space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <span className="px-2.5 py-0.5 rounded-full bg-violet-50 text-violet-700 border border-violet-200/80 text-xs font-medium">
              Phạm vi chống nhìn bài: {radius} bàn xung quanh
            </span>
            <h3 className="text-base font-bold text-slate-900 mt-1.5">
              Sơ đồ chỗ ngồi: {roomName} ({roster.length} thí sinh · {seatingData.activeCount} ghế)
            </h3>
            <p className="text-xs text-slate-500">
              Chọn một ghế để xem các ghế lân cận. Vuốt ngang nếu sơ đồ rộng hơn màn hình.
            </p>
          </div>

          <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-teal-50 text-teal-700 border border-teal-200 text-xs font-semibold">
            <ShieldCheck className="w-4 h-4" />
            <span>{seatingData.error ? 'Chưa có phương án' : 'Trùng mã liền kề ' + seatingData.acr + '%'}</span>
          </div>
        </div>

        <div className="w-full max-w-64 mx-auto py-1.5 rounded-full bg-slate-900 text-white text-center text-[11px] font-semibold">
          BẢNG PHÒNG THI
        </div>
        {seatingData.error && <p role="alert" className="text-sm text-red-700">{seatingData.error}</p>}
        {seatingData.local && <p className="text-xs">Đang tính sơ đồ cục bộ trên trình duyệt.</p>}
        {seatingData.unseated > 0 && <p role="alert" className="text-amber-800">Còn {seatingData.unseated} thí sinh chưa có ghế.</p>}

        {selectedSeat && (
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-violet-50 px-3 py-2 text-sm">
            <span aria-live="polite">Ghế đang chọn ({selectedSeat.split('-').map(v => Number(v) + 1).join(', ')})</span>
            <button type="button" className="min-h-11 rounded-lg bg-white px-3 text-violet-900 font-semibold" onClick={() => toggleBroken(selectedSeat)}>
              {brokenSet.has(selectedSeat) ? 'Đưa ghế vào sử dụng' : 'Đánh dấu ghế không sử dụng'}
            </button>
          </div>
        )}
        <div className="overflow-x-auto py-2 relative" role="region" tabIndex={0} aria-label="Sơ đồ chỗ ngồi, có thể cuộn ngang">
          {inspectedSeat && (
            <div className="mb-2 flex items-center justify-center gap-2 text-[11px] text-teal-700">
              <svg width="24" height="14" viewBox="0 0 24 14" className="inline-block">
                <line x1="2" y1="7" x2="22" y2="7" stroke="#0d9488" strokeWidth="2" strokeDasharray="3 2" />
                <circle cx="2" cy="7" r="2.5" fill="#7c3aed" />
                <circle cx="22" cy="7" r="2.5" fill="#0d9488" />
              </svg>
              <span>Ghế gần vị trí đang chọn · lệch tối đa {radius} hàng và {radius} cột</span>
            </div>
          )}
          <div className="relative mx-auto w-fit">
            {inspectedSeat && !brokenSet.has(inspectedSeat) && (() => {
              const [hr, hc] = inspectedSeat.split('-').map(Number);
              const rays = [];
              for (let r = 0; r < rows; r++) {
                for (let c = 0; c < cols; c++) {
                  if (r === hr && c === hc) continue;
                  if (brokenSet.has(`${r}-${c}`)) continue;
                  if (Math.max(Math.abs(hr - r), Math.abs(hc - c)) <= radius) {
                    rays.push({ r, c });
                  }
                }
              }
              return (
                <svg
                  className="pointer-events-none absolute inset-0 w-full h-full z-20"
                  viewBox={`0 0 ${cols * 100} ${rows * 100}`}
                  preserveAspectRatio="none"
                >
                  {rays.map((nb) => (
                    <line
                      key={`${nb.r}-${nb.c}`}
                      x1={hc * 100 + 50}
                      y1={hr * 100 + 50}
                      x2={nb.c * 100 + 50}
                      y2={nb.r * 100 + 50}
                      stroke="#0d9488"
                      strokeWidth="3"
                      strokeDasharray="6 4"
                      strokeOpacity="0.7"
                    />
                  ))}
                  <circle cx={hc * 100 + 50} cy={hr * 100 + 50} r="7" fill="#7c3aed" fillOpacity="0.85" />
                </svg>
              );
            })()}
          <div
            className="grid gap-2 mx-auto w-fit relative z-10"
            style={{ gridTemplateColumns: `repeat(${cols}, minmax(84px, 1fr))` }}
          >
            {Array.from({ length: rows }).map((_, r) =>
              Array.from({ length: cols }).map((__, c) => {
                const key = `${r}-${c}`;
                const isBroken = brokenSet.has(key);
                const codeNum = colorsMap[key] || 1;
                const styleClass = CODE_PALETTE[(codeNum - 1) % CODE_PALETTE.length];
                const isHovered = inspectedSeat === key;
                const isChebyshev = isNeighborChebyshev(r, c);
                const student = rosterMap[key];
                const isSuspected = Boolean(student && suspectedSet.has(student.studentId));

                if (isBroken) {
                  return (
                    <button
                      key={key}
                      type="button"
                      aria-label={`Ghế hàng ${r + 1}, cột ${c + 1}, không sử dụng`}
                      aria-pressed={selectedSeat === key}
                      onClick={() => setSelectedSeat(key)}
                      style={{ backgroundImage: "repeating-linear-gradient(135deg, #f8fafc, #f8fafc 6px, #e2e8f0 6px, #e2e8f0 12px)" }}
                      className="h-16 rounded-xl border border-dashed border-slate-300 text-slate-500 flex flex-col items-center justify-center text-[10px] font-medium cursor-pointer hover:border-slate-400 transition"
                    >
                      <span>({r + 1},{c + 1})</span>
                      <span>KHÔNG SỬ DỤNG</span>
                    </button>
                  );
                }

                return (
                  <button
                    key={key}
                    type="button"
                    onPointerEnter={(event) => { if (event.pointerType === "mouse") setHoveredSeat(key); }}
                    onPointerLeave={() => setHoveredSeat(null)}
                    onClick={() => setSelectedSeat(key)}
                    aria-label={`Ghế hàng ${r + 1}, cột ${c + 1}${student ? ", " + student.fullName : ""}${seatingData.error ? "" : ", mã " + (100 + codeNum)}`}
                    aria-pressed={selectedSeat === key}
                    className={`h-16 px-1.5 rounded-xl border flex flex-col items-center justify-center transition-all cursor-pointer relative ${styleClass} ${
                      isSuspected
                        ? 'ring-2 ring-rose-500 border-rose-500 bg-rose-50/90 text-rose-950 z-10'
                        : isHovered
                        ? 'scale-105 ring-2 ring-violet-600 shadow-md z-10'
                        : isChebyshev
                        ? 'ring-2 ring-teal-500 scale-[1.02]'
                        : inspectedSeat
                        ? 'opacity-65'
                        : ''
                    }`}
                  >
                    <span className="text-[9px] opacity-75 font-mono">
                      {student ? student.studentId : `G(${r + 1},${c + 1})`}
                    </span>
                    <span className="text-xs font-semibold">{seatingData.error ? '—' : 'Mã ' + (100 + codeNum)}</span>
                    {student && (
                      <span className="text-[9px] truncate max-w-full opacity-80">
                        {student.fullName.split(' ').slice(-2).join(' ')}
                      </span>
                    )}
                    {isSuspected && (
            <span className="absolute -top-1.5 -left-1.5 px-1.5 rounded-full bg-rose-600 text-white text-[9px] font-semibold">
              Soát lại
                      </span>
                    )}
                    {isChebyshev && (
                      <span className="absolute -top-1.5 -right-1.5 px-1.5 rounded-full bg-teal-600 text-white text-[9px] font-semibold">
                        r≤{radius}
                      </span>
                    )}
                  </button>
                );
              })
            )}
          </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-slate-100">
          <div className="flex flex-wrap items-center gap-3 text-xs text-slate-600">
            <span className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-teal-600"></span> Vùng lân cận r={radius}
            </span>
            <span className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full border border-dashed border-slate-400 bg-slate-100"></span>{' '}
              Không sử dụng
            </span>
            <span className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-rose-600"></span> Cần soát lại (sàng lọc)
            </span>
          </div>

          <div className="flex max-w-full flex-wrap items-center gap-2 [&>button]:min-h-11">
            <button
              type="button"
              disabled={incomplete || !roster.length}
              onClick={handleExportRoomCSV}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-violet-50 hover:bg-violet-100 text-violet-800 border border-violet-200 text-xs font-semibold cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Xuất danh sách phòng</span>
            </button>

            <button
              type="button"
              disabled={incomplete}
              onClick={() =>
                printSeatingPosterPDF({
                  roomName,
                  rows,
                  cols,
                  broken: brokenSet,
                  seatingData,
                })
              }
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-teal-50 hover:bg-teal-100 text-teal-800 border border-teal-200 text-xs font-semibold cursor-pointer"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>In sơ đồ phòng</span>
            </button>

            {onProceedBenchmark && (
              <button
                type="button"
                onClick={onProceedBenchmark}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-violet-600 hover:bg-violet-700 text-white text-xs font-semibold cursor-pointer"
              >
                <span>Đối chiếu hiệu quả</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>
      </div>

      <div className="lg:col-span-4 min-w-0 bg-white rounded-2xl p-3 sm:p-6 border border-slate-200/80 shadow-2xs space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="font-bold text-sm text-slate-900">Xếp chỗ tự động</h3>
          <button
            type="button"
            onClick={onResetRoom}
            className="inline-flex items-center gap-1 text-xs font-medium text-violet-600 hover:underline cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" /> Khôi phục phòng này
          </button>
        </div>

        <div className="space-y-3 text-xs">
          <div>
            <div className="flex justify-between font-medium text-slate-700 mb-1">
              <span>Phạm vi chống nhìn bài:</span>
              <span className="font-mono font-semibold text-violet-700">r = {radius}</span>
            </div>
            <select
              value={radius}
              onChange={(e) => setRadius?.(Number(e.target.value))}
              className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-slate-800"
            >
              <option value={1}>r = 1 (ghế kề ngang, dọc hoặc chéo)</option>
              <option value={2}>r = 2 (lân cận trong phạm vi hai hàng, hai cột)</option>
            </select>
          </div>

          <div>
            <div className="flex justify-between font-medium text-slate-700 mb-1">
              <span>Số hàng ghế (R):</span>
              <span className="font-mono font-semibold text-violet-700">{rows} hàng</span>
            </div>
            <input
              type="range"
              aria-label="Số hàng ghế"
              min="1"
              max="30"
              value={rows}
              onChange={(e) => setRows?.(Number(e.target.value))}
              className="w-full accent-violet-600"
            />
          </div>

          <div>
            <div className="flex justify-between font-medium text-slate-700 mb-1">
              <span>Số cột ghế (C):</span>
              <span className="font-mono font-semibold text-violet-700">{cols} cột</span>
            </div>
            <input
              type="range"
              aria-label="Số cột ghế"
              min="1"
              max="30"
              value={cols}
              onChange={(e) => setCols?.(Number(e.target.value))}
              className="w-full accent-violet-600"
            />
          </div>
        </div>
        {seatingData.maxClique > 0 && (
          <dl className="space-y-2 border-t border-slate-100 pt-3 text-sm">
            <div className="flex justify-between gap-2"><dt>Số mã tối thiểu theo nhóm ghế đôi một kề nhau</dt><dd className="font-semibold">{seatingData.maxClique} mã</dd></div>
            {!seatingData.error && <>
              <div className="flex justify-between gap-2"><dt>Số mã phương án đang dùng</dt><dd className="font-semibold">{seatingData.chromaticUsed} mã</dd></div>
              <div className="flex justify-between gap-2"><dt>Tối ưu về số mã</dt><dd className="font-semibold">{seatingData.isOptimalCertified ? 'Đã chứng nhận' : 'Chưa chứng nhận'}</dd></div>
            </>}
          </dl>
        )}

        <div className="space-y-2 pt-2 border-t border-slate-100">
          <div className="text-xs font-semibold text-slate-900">
            Phân bổ số bản từng mã đề:
          </div>
          <div className="max-h-36 overflow-y-auto space-y-2 pr-1">
            {Object.entries(colorCounts)
              .filter(([, cnt]) => cnt > 0)
              .map(([cNum, cnt]) => {
                const pct = seatingData?.activeCount
                  ? Math.round((cnt / seatingData.activeCount) * 100)
                  : 0;
                return (
                  <div key={cNum} className="space-y-0.5">
                    <div className="flex justify-between text-xs">
                      <span className="font-medium text-slate-700">Mã {100 + Number(cNum)}</span>
                      <span className="font-mono text-slate-500">
                        {cnt} bản ({pct}%)
                      </span>
                    </div>
                    <div className="w-full h-1.5 rounded-full bg-slate-100 overflow-hidden">
                      <div
                        style={{ width: `${pct}%` }}
                        className="h-full bg-violet-600 rounded-full"
                      />
                    </div>
                  </div>
                );
              })}
          </div>
        </div>
      </div>
    </div>
  );
}
