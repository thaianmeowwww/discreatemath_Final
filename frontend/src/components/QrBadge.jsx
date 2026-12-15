import React from 'react';
import { buildQrSvgString } from '../utils/qrCode.js';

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
