// src/components/QrBadge.jsx
import React from 'react';

export function buildQrSvgString(seedText = 'VJU-101', size = 72) {
  const cells = 21;
  const pad = 2;
  const total = cells + pad * 2;
  const cellSize = size / total;

  let hash = 2166136261;
  const str = String(seedText || 'VJU-101');
  for (let i = 0; i < str.length; i++) {
    hash ^= str.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }

  const isFinder = (r, c) => {
    const inBox = (br, bc) => r >= br && r < br + 7 && c >= bc && c < bc + 7;
    return inBox(0, 0) || inBox(0, cells - 7) || inBox(cells - 7, 0);
  };

  const rects = [];
  const drawFinder = (br, bc) => {
    rects.push(`<rect x="${((bc + pad) * cellSize).toFixed(2)}" y="${((br + pad) * cellSize).toFixed(2)}" width="${(7 * cellSize).toFixed(2)}" height="${(7 * cellSize).toFixed(2)}" fill="#0f172a"/>`);
    rects.push(`<rect x="${((bc + pad + 1) * cellSize).toFixed(2)}" y="${((br + pad + 1) * cellSize).toFixed(2)}" width="${(5 * cellSize).toFixed(2)}" height="${(5 * cellSize).toFixed(2)}" fill="#ffffff"/>`);
    rects.push(`<rect x="${((bc + pad + 2) * cellSize).toFixed(2)}" y="${((br + pad + 2) * cellSize).toFixed(2)}" width="${(3 * cellSize).toFixed(2)}" height="${(3 * cellSize).toFixed(2)}" fill="#0f172a"/>`);
  };
  drawFinder(0, 0);
  drawFinder(0, cells - 7);
  drawFinder(cells - 7, 0);

  for (let r = 0; r < cells; r++) {
    for (let c = 0; c < cells; c++) {
      if (isFinder(r, c)) continue;
      if (r === 6 || c === 6) {
        if ((r + c) % 2 === 0) {
          rects.push(`<rect x="${((c + pad) * cellSize).toFixed(2)}" y="${((r + pad) * cellSize).toFixed(2)}" width="${(cellSize + 0.15).toFixed(2)}" height="${(cellSize + 0.15).toFixed(2)}" fill="#0f172a"/>`);
        }
        continue;
      }
      const v = Math.imul(hash ^ (r * 37 + c * 19 + r * c * 7), 2654435761) >>> 0;
      if ((v & 1) === 1) {
        rects.push(`<rect x="${((c + pad) * cellSize).toFixed(2)}" y="${((r + pad) * cellSize).toFixed(2)}" width="${(cellSize + 0.15).toFixed(2)}" height="${(cellSize + 0.15).toFixed(2)}" fill="#0f172a"/>`);
      }
    }
  }

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}" style="background:#ffffff;border:1px solid #cbd5e1;border-radius:6px;display:block">${rects.join('')}</svg>`;
}

export default function QrBadge({ value = 'VJU-101', size = 68, label = '' }) {
  const svg = buildQrSvgString(value, size);
  return (
    <div className="inline-flex flex-col items-center gap-1 shrink-0">
      <div dangerouslySetInnerHTML={{ __html: svg }} />
      {label ? (
        <span className="text-[10px] font-mono font-semibold text-slate-600 tracking-wide">
          {label}
        </span>
      ) : null}
    </div>
  );
}
