// src/components/MathText.jsx
import React, { useMemo } from 'react';

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

export default function MathText({ text = '', className = '' }) {
  const html = useMemo(() => {
    if (text === null || text === undefined) return '';
    const raw = String(text);
    const katex = typeof window !== 'undefined' ? window.katex : null;
    if (!katex || !raw.includes('$')) return escapeHtml(raw);

    const parts = raw.split(/(\$\$[\s\S]+?\$\$|\$[^$\n]+?\$)/g);
    return parts
      .map((part) => {
        if (part.startsWith('$$') && part.endsWith('$$') && part.length > 4) {
          try {
            return katex.renderToString(part.slice(2, -2).trim(), {
              displayMode: true,
              throwOnError: false,
            });
          } catch {
            return escapeHtml(part);
          }
        }
        if (part.startsWith('$') && part.endsWith('$') && part.length > 2) {
          try {
            return katex.renderToString(part.slice(1, -1).trim(), {
              displayMode: false,
              throwOnError: false,
            });
          } catch {
            return escapeHtml(part);
          }
        }
        return escapeHtml(part);
      })
      .join('');
  }, [text]);

  return <span className={className} dangerouslySetInnerHTML={{ __html: html }} />;
}
