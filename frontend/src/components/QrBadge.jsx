// src/components/QrBadge.jsx
// Bộ mã hóa QR Code chuẩn ISO/IEC 18004 (Byte Mode, ECC Level M, Version 1–6, không cần thư viện ngoài)
import React from 'react';

const FORMAT_INFO_M = [
  0x5412, 0x5125, 0x5e7c, 0x5b4b,
  0x45f9, 0x40ce, 0x4f97, 0x4aa0,
];

// [version, size, totalDataCodewords, numBlocks, ecPerBlock, alignmentCenters]
const VERSION_TABLE_M = [
  [1, 21, 16, 1, 10, []],
  [2, 25, 28, 1, 16, [6, 18]],
  [3, 29, 44, 1, 26, [6, 22]],
  [4, 33, 64, 2, 18, [6, 26]],
  [5, 37, 86, 2, 24, [6, 30]],
  [6, 41, 108, 4, 16, [6, 34]],
];

// Bảng tra GF(256) với đa thức nguyên thủy 0x11D
const GF_EXP = new Uint8Array(512);
const GF_LOG = new Uint8Array(256);
(() => {
  let x = 1;
  for (let i = 0; i < 255; i++) {
    GF_EXP[i] = x;
    GF_LOG[x] = i;
    x <<= 1;
    if (x & 0x100) x ^= 0x11d;
  }
  for (let i = 255; i < 512; i++) {
    GF_EXP[i] = GF_EXP[i - 255];
  }
})();

function gfMul(a, b) {
  if (a === 0 || b === 0) return 0;
  return GF_EXP[GF_LOG[a] + GF_LOG[b]];
}

function rsGeneratorPoly(deg) {
  let poly = [1];
  for (let i = 0; i < deg; i++) {
    const next = new Array(poly.length + 1).fill(0);
    const factor = GF_EXP[i];
    for (let j = 0; j < poly.length; j++) {
      next[j] ^= poly[j];
      next[j + 1] ^= gfMul(poly[j], factor);
    }
    poly = next;
  }
  return poly;
}

function rsEncode(data, ecLen) {
  const gen = rsGeneratorPoly(ecLen);
  const rem = new Array(ecLen).fill(0);
  for (let i = 0; i < data.length; i++) {
    const factor = data[i] ^ rem[0];
    rem.shift();
    rem.push(0);
    if (factor !== 0) {
      for (let j = 0; j < ecLen; j++) {
        rem[j] ^= gfMul(gen[j + 1], factor);
      }
    }
  }
  return rem;
}

function utf8Bytes(str) {
  if (typeof TextEncoder !== 'undefined') {
    return Array.from(new TextEncoder().encode(String(str)));
  }
  const encoded = unescape(encodeURIComponent(String(str)));
  const out = [];
  for (let i = 0; i < encoded.length; i++) out.push(encoded.charCodeAt(i));
  return out;
}

function maskCond(m, r, c) {
  switch (m) {
    case 0: return (r + c) % 2 === 0;
    case 1: return r % 2 === 0;
    case 2: return c % 3 === 0;
    case 3: return (r + c) % 3 === 0;
    case 4: return (Math.floor(r / 2) + Math.floor(c / 3)) % 2 === 0;
    case 5: return ((r * c) % 2) + ((r * c) % 3) === 0;
    case 6: return (((r * c) % 2) + ((r * c) % 3)) % 2 === 0;
    default: return (((r + c) % 2) + ((r * c) % 3)) % 2 === 0;
  }
}

function penaltyScore(grid, size) {
  let score = 0;
  // N1: 5+ ô liên tiếp cùng màu theo hàng / cột
  for (let r = 0; r < size; r++) {
    let run = 1;
    for (let c = 1; c < size; c++) {
      if (grid[r][c] === grid[r][c - 1]) {
        run++;
        if (run === 5) score += 3;
        else if (run > 5) score += 1;
      } else {
        run = 1;
      }
    }
  }
  for (let c = 0; c < size; c++) {
    let run = 1;
    for (let r = 1; r < size; r++) {
      if (grid[r][c] === grid[r - 1][c]) {
        run++;
        if (run === 5) score += 3;
        else if (run > 5) score += 1;
      } else {
        run = 1;
      }
    }
  }
  // N2: khối 2x2 cùng màu
  for (let r = 0; r < size - 1; r++) {
    for (let c = 0; c < size - 1; c++) {
      const v = grid[r][c];
      if (v === grid[r][c + 1] && v === grid[r + 1][c] && v === grid[r + 1][c + 1]) {
        score += 3;
      }
    }
  }
  // N3: mẫu giống ô định vị 1:1:3:1:1
  const matchPattern = (arr, start) => {
    const p1 = [1, 0, 1, 1, 1, 0, 1, 0, 0, 0, 0];
    const p2 = [0, 0, 0, 0, 1, 0, 1, 1, 1, 0, 1];
    let ok1 = true;
    let ok2 = true;
    for (let k = 0; k < 11; k++) {
      if (arr[start + k] !== p1[k]) ok1 = false;
      if (arr[start + k] !== p2[k]) ok2 = false;
      if (!ok1 && !ok2) return false;
    }
    return ok1 || ok2;
  };
  for (let r = 0; r < size; r++) {
    for (let c = 0; c <= size - 11; c++) {
      if (matchPattern(grid[r], c)) score += 40;
    }
  }
  for (let c = 0; c < size; c++) {
    const col = new Array(size);
    for (let r = 0; r < size; r++) col[r] = grid[r][c];
    for (let r = 0; r <= size - 11; r++) {
      if (matchPattern(col, r)) score += 40;
    }
  }
  // N4: tỷ lệ ô đen / trắng
  let dark = 0;
  for (let r = 0; r < size; r++) {
    for (let c = 0; c < size; c++) dark += grid[r][c];
  }
  const pct = Math.floor((dark * 100) / (size * size));
  score += Math.floor(Math.abs(pct - 50) / 5) * 10;
  return score;
}

export function encodeQrMatrix(text = 'VJU-101') {
  const rawBytes = utf8Bytes(text || 'VJU-101').slice(0, 106);
  const chosen =
    VERSION_TABLE_M.find((row) => rawBytes.length <= row[2] - 2) ||
    VERSION_TABLE_M[VERSION_TABLE_M.length - 1];
  const [, size, totalDataCw, numBlocks, ecPerBlock, alignCenters] = chosen;

  const bits = [];
  const pushBits = (val, len) => {
    for (let i = len - 1; i >= 0; i--) bits.push((val >> i) & 1);
  };

  pushBits(0b0100, 4); // Byte mode
  pushBits(rawBytes.length, 8);
  for (let i = 0; i < rawBytes.length; i++) pushBits(rawBytes[i], 8);
  pushBits(0, Math.min(4, totalDataCw * 8 - bits.length));
  while (bits.length % 8 !== 0) bits.push(0);

  const dataCw = [];
  for (let i = 0; i < bits.length; i += 8) {
    let b = 0;
    for (let j = 0; j < 8; j++) b = (b << 1) | bits[i + j];
    dataCw.push(b);
  }
  const padBytes = [0xec, 0x11];
  let pi = 0;
  while (dataCw.length < totalDataCw) {
    dataCw.push(padBytes[pi & 1]);
    pi++;
  }

  const blockSize = Math.floor(totalDataCw / numBlocks);
  const dataBlocks = [];
  const ecBlocks = [];
  for (let b = 0; b < numBlocks; b++) {
    const blk = dataCw.slice(b * blockSize, (b + 1) * blockSize);
    dataBlocks.push(blk);
    ecBlocks.push(rsEncode(blk, ecPerBlock));
  }

  const finalCw = [];
  for (let i = 0; i < blockSize; i++) {
    for (let b = 0; b < numBlocks; b++) finalCw.push(dataBlocks[b][i]);
  }
  for (let i = 0; i < ecPerBlock; i++) {
    for (let b = 0; b < numBlocks; b++) finalCw.push(ecBlocks[b][i]);
  }

  const mat = Array.from({ length: size }, () => new Array(size).fill(0));
  const isFunc = Array.from({ length: size }, () => new Array(size).fill(false));

  const setFunc = (r, c, val) => {
    if (r >= 0 && r < size && c >= 0 && c < size) {
      mat[r][c] = val ? 1 : 0;
      isFunc[r][c] = true;
    }
  };

  const drawFinder = (br, bc) => {
    for (let dr = -1; dr <= 7; dr++) {
      for (let dc = -1; dc <= 7; dc++) {
        const r = br + dr;
        const c = bc + dc;
        if (r >= 0 && r < size && c >= 0 && c < size) {
          const inOuter = dr >= 0 && dr <= 6 && dc >= 0 && dc <= 6;
          const inBorder = dr === 0 || dr === 6 || dc === 0 || dc === 6;
          const inCenter = dr >= 2 && dr <= 4 && dc >= 2 && dc <= 4;
          setFunc(r, c, inOuter && (inBorder || inCenter));
        }
      }
    }
  };

  drawFinder(0, 0);
  drawFinder(0, size - 7);
  drawFinder(size - 7, 0);

  for (let i = 8; i < size - 8; i++) {
    setFunc(6, i, i % 2 === 0);
    setFunc(i, 6, i % 2 === 0);
  }

  for (const ar of alignCenters) {
    for (const ac of alignCenters) {
      if ((ar === 6 && ac === 6) || (ar === 6 && ac === size - 7) || (ar === size - 7 && ac === 6)) {
        continue;
      }
      for (let dr = -2; dr <= 2; dr++) {
        for (let dc = -2; dc <= 2; dc++) {
          setFunc(ar + dr, ac + dc, Math.max(Math.abs(dr), Math.abs(dc)) !== 1);
        }
      }
    }
  }

  for (let i = 0; i < 9; i++) {
    if (i !== 6) {
      setFunc(8, i, 0);
      setFunc(i, 8, 0);
    }
  }
  for (let i = 0; i < 8; i++) {
    setFunc(8, size - 1 - i, 0);
    setFunc(size - 1 - i, 8, 0);
  }
  setFunc(size - 8, 8, 1);

  const bitStream = [];
  for (let i = 0; i < finalCw.length; i++) {
    for (let b = 7; b >= 0; b--) bitStream.push((finalCw[i] >> b) & 1);
  }

  let bi = 0;
  let up = true;
  for (let c = size - 1; c > 0; c -= 2) {
    if (c === 6) c--;
    for (let step = 0; step < size; step++) {
      const r = up ? size - 1 - step : step;
      for (let dc = 0; dc >= -1; dc--) {
        const cc = c + dc;
        if (!isFunc[r][cc]) {
          mat[r][cc] = bi < bitStream.length ? bitStream[bi] : 0;
          bi++;
        }
      }
    }
    up = !up;
  }

  let bestGrid = null;
  let bestScore = Infinity;

  for (let m = 0; m < 8; m++) {
    const g = mat.map((row) => row.slice());
    for (let r = 0; r < size; r++) {
      for (let c = 0; c < size; c++) {
        if (!isFunc[r][c] && maskCond(m, r, c)) {
          g[r][c] ^= 1;
        }
      }
    }
    const fmt = FORMAT_INFO_M[m];
    for (let i = 0; i < 6; i++) g[8][i] = (fmt >> (14 - i)) & 1;
    g[8][7] = (fmt >> 8) & 1;
    g[8][8] = (fmt >> 7) & 1;
    g[7][8] = (fmt >> 6) & 1;
    for (let i = 0; i < 6; i++) g[5 - i][8] = (fmt >> (5 - i)) & 1;
    for (let i = 0; i < 8; i++) g[8][size - 1 - i] = (fmt >> i) & 1;
    for (let i = 0; i < 7; i++) g[size - 1 - i][8] = (fmt >> (14 - i)) & 1;
    g[size - 8][8] = 1;

    const sc = penaltyScore(g, size);
    if (sc < bestScore) {
      bestScore = sc;
      bestGrid = g;
    }
  }

  return bestGrid;
}

export function buildQrSvgString(text = 'VJU-101', size = 76) {
  const grid = encodeQrMatrix(text);
  const n = grid.length;
  const quiet = 3; // Viền trắng chuẩn để camera điện thoại nhận diện nhanh
  const total = n + quiet * 2;

  const paths = [];
  for (let r = 0; r < n; r++) {
    for (let c = 0; c < n; c++) {
      if (grid[r][c]) {
        paths.push(`M${c + quiet},${r + quiet}h1v1h-1z`);
      }
    }
  }

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 ${total} ${total}" shape-rendering="crispEdges" style="background:#ffffff;border:1px solid #cbd5e1;border-radius:6px;display:block"><rect width="${total}" height="${total}" fill="#ffffff"/><path d="${paths.join('')}" fill="#0f172a"/></svg>`;
}

export default function QrBadge({ value = 'VJU-101', size = 76, label = '' }) {
  const svg = buildQrSvgString(value, size);
  return (
    <div className="inline-flex flex-col items-center gap-1 shrink-0" title={`Quét mã QR: ${value}`}>
      <div dangerouslySetInnerHTML={{ __html: svg }} />
      {label ? (
        <span className="text-[10px] font-mono font-semibold text-slate-600 tracking-wide">
          {label}
        </span>
      ) : null}
    </div>
  );
}
