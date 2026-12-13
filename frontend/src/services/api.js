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

export async function fetchQuestionBank3000(limit = 3000) {
  const res = await fetch(`${API_BASE}/api/v1/questions/bank?limit=${limit}`, {
    signal: AbortSignal.timeout(6000),
  });
  if (!res.ok) throw new Error('Không thể tải ngân hàng 3.000 câu từ Backend');
  return res.json();
}

export async function fetchDerangedCodes(numQuestions, numCodes, seed = 42, minDistance = null) {
  try {
    const payload = { num_questions: numQuestions, num_codes: numCodes, seed };
    if (minDistance != null) payload.min_distance = minDistance;
    const res = await fetch(`${API_BASE}/api/exams/generate`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
      signal: AbortSignal.timeout(2500),
    });
    if (!res.ok) throw new Error('API Error');
    const data = await res.json();
    return {
      source: 'FastAPI Backend',
      codes: data.codes.map((c) => ({ codeId: c.code_id, order: c.order })),
      hammingMatrix: data.hamming_matrix,
      derangementSpace: data.derangement_space,
      minDistance: data.min_distance,
    };
  } catch {
    const local = generateDerangedCodes(numQuestions, numCodes);
    return { source: 'Local Core (Fallback)', ...local };
  }
}

export async function downloadExamPDF(numQuestions, numCodes, seed = 42, minDistance = null) {
  const payload = { num_questions: numQuestions, num_codes: numCodes, seed };
  if (minDistance != null) payload.min_distance = minDistance;
  const res = await fetch(`${API_BASE}/api/exams/export-pdf`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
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

export async function analyzeIrtBackend(responseMatrix, students = null, zThreshold = 3.0) {
  const res = await fetch(`${API_BASE}/api/v1/grading/analyze-irt`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      response_matrix: responseMatrix,
      students,
      z_threshold: zThreshold,
    }),
    signal: AbortSignal.timeout(10000),
  });
  if (!res.ok) throw new Error('Không thể phân tích 2PL-IRT từ Backend');
  return res.json();
}

export async function assembleParallelExamsBackend(numForms = 2) {
  try {
    const res = await fetch(`${API_BASE}/api/v1/exams/assemble-parallel`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        num_forms: numForms,
        matrix_cells: [
          { topic: 'Tổ hợp & Hoán vị', level: 'Nhận biết', count: 2 },
          { topic: 'Lý thuyết Đồ thị', level: 'Thông hiểu', count: 2 },
          { topic: 'Logic & Chứng minh', level: 'Vận dụng', count: 2 },
        ],
        theta_grid: [-2.0, -1.0, 0.0, 1.0, 2.0],
        pool_limit: 200,
      }),
      signal: AbortSignal.timeout(8000),
    });
    if (!res.ok) throw new Error('API Error');
    return await res.json();
  } catch {
    return {
      solver: 'HiGHS-MILP (Local Demo Fallback)',
      num_forms: numForms,
      theta_grid: [-2.0, -1.0, 0.0, 1.0, 2.0],
      target_tif: [0.58, 1.32, 1.94, 1.28, 0.55],
      tif_by_form: [
        [0.57, 1.33, 1.95, 1.27, 0.56],
        [0.59, 1.31, 1.93, 1.29, 0.54],
      ],
      lower_bound: 0.0112,
      upper_bound: 0.0112,
      mip_gap: 0.0,
      forms: [
        ['Q0001', 'Q0016', 'Q0007', 'Q0027', 'Q0013', 'Q0033'],
        ['Q0021', 'Q0041', 'Q0047', 'Q0067', 'Q0053', 'Q0073'],
      ],
    };
  }
}
