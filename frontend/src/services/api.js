import { reviewOffline } from '../core/reviewDemo.js';
import { parseScoresOrResponsesFile, summarizeResults } from '../core/assessmentCore.js';
import { encodeCsv } from '../utils/csv.js';
import { runLocalMppExperiment } from '../core/mppExperiment.js';
import { assembleParallelExamsDemo, assemblyThetaGrid } from '../core/parallelAssemblyDemo.js';

const API_BASE = (import.meta.env?.VITE_API_URL ?? (typeof window === 'undefined' ? 'http://127.0.0.1:8000' : '')).replace(/\/$/, '');

class ApiConnectionError extends Error {}

async function request(path, data, { signal = AbortSignal.timeout(90000), pdf = false } = {}) {
  const multipart = data instanceof FormData;
  const options = data ? {
    method: 'POST',
    headers: multipart ? {} : { 'Content-Type': 'application/json' },
    body: multipart ? data : JSON.stringify(data),
  } : {};
  let res;
  try {
    res = await fetch(API_BASE + '/api/v1/' + path, { ...options, signal });
  } catch (error) {
    if (error instanceof TypeError || error.name === 'TimeoutError') {
      throw new ApiConnectionError('Không liên lạc được với máy chủ hoặc máy chủ phản hồi quá chậm. Kiểm tra máy chủ đang chạy rồi thử lại.', { cause: error });
    }
    throw error;
  }
  if (!res.ok) {
    const { detail } = await res.json().catch(() => ({}));
    const message = Array.isArray(detail) ? detail.map(e => e.msg).join(', ') : detail;
    if (message) throw Error(message);
    const route = '/api/v1/' + path.split('?')[0];
    throw Error(res.status === 404
      ? `HTTP 404: không tìm thấy API ${route}. Kiểm tra địa chỉ backend và mã kỳ thi đã lưu.`
      : `Máy chủ trả lỗi HTTP ${res.status} tại ${route}.`);
  }
  return pdf ? res.blob() : res.json();
}

export async function checkBackendHealth() {
  try {
    return (await request('health', null, { signal: AbortSignal.timeout(3000) })).status === 'ok';
  } catch {
    return false;
  }
}

export async function fetchQuestionBank(scope, signal) {
  const questions = [];
  for (;;) {
    const params = new URLSearchParams({ scope, offset: String(questions.length), limit: '1000' });
    const page = await request('questions/bank?' + params, null, { signal });
    questions.push(...page.questions.map(q => ({ ...q, answer: q.answerLetter, fromBank: true })));
    if (!page.questions.length || questions.length >= page.available) return questions;
  }
}

export function importQuestions(questions) {
  return request('questions/import', { questions });
}

export function generateParameterizedQuestions(count, seed) {
  return request('questions/import', { generate_param_count: count, seed });
}

export async function runPermutationUniformityExperiment({ samples = 9000, seed } = {}) {
  const params = new URLSearchParams({ samples: String(samples) });
  if (seed != null) params.set('seed', String(seed));
  try {
    const result = await request('experiments/permutation-uniformity?' + params, null, { signal: AbortSignal.timeout(5000) });
    return { ...result, source: 'backend' };
  } catch (error) {
    if (error instanceof ApiConnectionError) {
      return runLocalMppExperiment({ samples, seed });
    }
    throw error;
  }
}

export const analyzeWollackCollusion = async (payload, demo = false) => {
  try {
    return await request('collusion/wollack', payload, demo ? {signal: AbortSignal.timeout(3500)} : {});
  } catch (err) {
    if (demo && err instanceof ApiConnectionError) return reviewOffline(payload);
    throw err;
  }
};

export async function generateExam(payload, signal) {
  const data = await request('exams/generate', payload, { signal });
  return toExam(data, payload);
}

export async function fetchExam(examId) {
  try {
    const data = await request('exams/' + encodeURIComponent(examId));
    return toExam(data);
  } catch (error) {
    if (/không tìm thấy kỳ thi/i.test(error.message)) {
      throw Error('Mã kỳ thi này chưa có trong cơ sở dữ liệu của backend đang kết nối (HTTP 404). Hãy tạo và lưu đề trên đúng máy chủ rồi nhập lại mã.');
    }
    throw error;
  }
}

function toExam(data, payload = {}) {
  const codes = data.codes.map(code => ({
    codeId: code.code_id.replace('MÃ', 'Mã'), order: code.order, answerKey: code.answer_key,
    items: code.items.map((item, i) => ({
      ...item, mode: 'abcd', part: 1, partPos: item.newPos, correctAnswer: code.answer_key[i],
    })),
  }));
  const questions = codes[0].items.map(item => {
    const options = [];
    item.option_order.forEach((orig, i) => { options[orig] = item.shuffledOptions[i]; });
    const answer = 'ABCD'[item.option_order['ABCD'.indexOf(item.correctAnswer)]];
    const { id, topic, level, content, mode, part, origPos } = item;
    return { id, topic, level, content, mode, part, origPos, options, answer };
  }).sort((a, b) => a.origPos - b.origPos);
  return {
    codes, questions, examId: data.exam_id, hammingMatrix: data.hamming_matrix,
    actualMinDist: data.min_distance, targetD: payload.min_distance ?? data.target_min_distance ?? data.min_distance,
    matrixCells: payload.matrix_cells, seed: data.seed, subjectName: data.subject_name,
    examTitle: data.exam_title, examDate: data.exam_date, durationMinutes: data.duration_minutes,
  };
}

function downloadFile(blob, filename) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = filename;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 30000);
}

export async function downloadExamPDF(examId, document = 'papers') {
  const blob = await request('exams/export-pdf', { exam_id: examId, document }, { pdf: true });
  downloadFile(blob, `KhaoThi-${examId.slice(0, 8)}-${document === 'answers' ? 'DapAn' : 'DeThi'}.pdf`);
}

export function downloadGradingTemplate(exam, roster = []) {
  const columns = Array.from({ length: exam.questions.length }, (_, i) => `q${i + 1}`);
  const rows = roster.length ? roster : [{}];
  const data = [['exam_id', 'student_id', 'exam_code', ...columns], ...rows.map(student =>
    [exam.examId, student.studentId, student.codeName, ...columns.map(() => '')])];
  const text = encodeCsv(data);
  downloadFile(new Blob(['\uFEFF', text], { type: 'text/csv;charset=utf-8' }), `Phieu-${exam.examId.slice(0, 8)}.csv`);
}

export function fetchOptimizedSeating(rows, cols, broken, numCodes, radius, signal) {
  return request('seating/optimize', {
    rows, cols, radius, num_codes: numCodes,
    broken_seats: [...broken].map(key => key.split('-').map(Number)),
  }, { signal });
}

function mapGrade(row) {
  return {
    studentId: row.student_id, roomId: row.room_id, examCode: row.exam_code,
    answers: row.canonical_answers, key: row.canonical_key,
    responses: row.binary_responses, correctCount: row.correct_count, rawScore: row.score,
  };
}

export async function analyzeFile(file, exam, questions, roster, signal, { allowSample = true } = {}) {
  const text = (await file.text()).trim();
  const printed = !/^[{[]/.test(text) && text.split(/\r?\n/, 1)[0].split(',').some(s => s.replaceAll('"', '').trim() === 'exam_code');
  let rows, irt, irtReason;
  if (printed) {
    if (!exam && !allowSample) throw Error('Hãy tạo đề trước khi tải phiếu theo mã đề.');
    const body = new FormData();
    body.append('file', file);
    if (exam) body.append('exam_id', exam.examId);
    const result = await request('grading/analyze-irt', body, { signal });
    rows = result.responses.map(mapGrade);
    irt = result.irt;
    irtReason = result.irt_reason;
    if (!exam) questions = [];
  } else {
    rows = parseScoresOrResponsesFile(text, questions.length);
    if (!rows.length) throw Error('Tệp không có dữ liệu điểm');
    if (rows.some(row => row.responses)) {
      if (!rows.every(row => row.responses)) throw Error('Thiếu ma trận trả lời của một số thí sinh');
      const result = await request('grading/analyze-irt', { response_matrix: rows.map(row => row.responses) }, { signal });
      irt = result.irt;
      irtReason = result.irt_reason;
    }
  }
  const byId = new Map(roster.map(s => [s.studentId, s]));
  const students = rows.map((s, i) => {
    const known = byId.get(s.studentId);
    return { ...s, roomId: s.roomId || known?.roomId || 'P01', fullName: s.fullName || known?.fullName || s.studentId,
      sessionId: known?.sessionId || 'Đợt 1', theta: irt?.thetas[i] };
  });
  const items = Array.from({ length: rows[0]?.responses?.length ?? 0 }, (_, i) => ({
    id: 'Q' + (i + 1), ...questions[i], aParam: irt?.items[i].a ?? null, bParam: irt?.items[i].b ?? null,
  }));
  return { ...summarizeResults(students, items, !!irt), imported: true, irt, irtReason, sample: printed && !exam };
}

export function assembleParallelExamsBackend(numForms = 2) {
  return request('exams/assemble-parallel', {
    num_forms: numForms,
    matrix_cells: [
      { topic: 'Tổ hợp & Hoán vị', level: 'Nhận biết', count: 2 },
      { topic: 'Lý thuyết Đồ thị', level: 'Thông hiểu', count: 2 },
      { topic: 'Logic & Chứng minh', level: 'Vận dụng', count: 2 },
    ],
    theta_grid: assemblyThetaGrid, pool_limit: 200,
  }, { signal: AbortSignal.timeout(16000) });
}

export async function runParallelAssemblyDemo() {
  try {
    return { ...await assembleParallelExamsBackend(2), source: 'backend' };
  } catch (error) {
    if (error instanceof ApiConnectionError) return assembleParallelExamsDemo();
    throw error;
  }
}
