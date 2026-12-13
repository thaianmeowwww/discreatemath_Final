import { generateDerangedCodes, optimizeSeatingDSATUR } from '../core/examgenCore';

const API_BASE = import.meta.env.VITE_API_URL || 'http://127.0.0.1:8000';

export async function checkBackendHealth() {
  try {
    const res = await fetch(`${API_BASE}/api/health`, { signal: AbortSignal.timeout(1500) });
    if (!res.ok) return false;
    const data = await res.json();
    return data.status === 'ok';
  } catch {
    return false;
  }
}

export async function fetchDerangedCodes(numQuestions, numCodes, seed = 42) {
  try {
    const res = await fetch(`${API_BASE}/api/exams/generate`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ num_questions: numQuestions, num_codes: numCodes, seed }),
      signal: AbortSignal.timeout(2500),
    });
    if (!res.ok) throw new Error('API Error');
    const data = await res.json();
    return {
      source: 'FastAPI Backend',
      codes: data.codes.map((c) => ({ codeId: c.code_id, order: c.order })),
      hammingMatrix: data.hamming_matrix,
      derangementSpace: data.derangement_space,
    };
  } catch {
    const local = generateDerangedCodes(numQuestions, numCodes);
    return { source: 'Local Core (Fallback)', ...local };
  }
}

export async function downloadExamPDF(numQuestions, numCodes, seed = 42) {
  const res = await fetch(`${API_BASE}/api/exams/export-pdf`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ num_questions: numQuestions, num_codes: numCodes, seed }),
  });
  if (!res.ok) throw new Error('Không thể xuất PDF từ Backend');
  const blob = await res.blob();
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `ExamGen_VJU_${numCodes}_MaDe.pdf`;
  a.click();
  URL.revokeObjectURL(url);
}

export async function fetchOptimizedSeating(rows, cols, brokenSet, numCodes = 4, radius = 1) {
  try {
    const brokenList = Array.from(brokenSet).map((key) => key.split('-').map(Number));
    const res = await fetch(`${API_BASE}/api/seating/optimize`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        rows,
        cols,
        broken_seats: brokenList,
        num_codes: numCodes,
        radius,
      }),
      signal: AbortSignal.timeout(2500),
    });
    if (!res.ok) throw new Error('API Error');
    const data = await res.json();
    return {
      source: 'FastAPI Backend',
      colors: data.seat_assignments,
      colorCounts: data.color_counts,
      activeCount: data.active_seats,
      acr: data.acr_percent,
    };
  } catch {
    const local = optimizeSeatingDSATUR(rows, cols, brokenSet, numCodes, radius);
    return { source: 'Local Core (Fallback)', ...local };
  }
}
