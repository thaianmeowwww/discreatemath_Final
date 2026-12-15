import { parseScoresOrResponsesFile, summarizeResults } from '../core/examgenCore.js';
import { sampleKeys } from '../data/sampleKeys.js';

const API_BASE = (import.meta.env?.VITE_API_URL || 'http://127.0.0.1:8000').replace(/\/$/, '');

async function request(path, data, { signal = AbortSignal.timeout(90000), pdf = false } = {}) {
  const multipart = data instanceof FormData;
  const options = data ? {
    method: 'POST',
    headers: multipart ? {} : { 'Content-Type': 'application/json' },
    body: multipart ? data : JSON.stringify(data),
  } : {};
  const res = await fetch(API_BASE + '/api/v1/' + path, { ...options, signal });
  if (!res.ok) {
    const { detail } = await res.json().catch(() => ({}));
    const message = Array.isArray(detail) ? detail.map(e => e.msg).join(', ') : detail;
    throw Error(message || 'Máy chủ trả lỗi HTTP ' + res.status);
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

export const fetchQuestionBank3000 = (limit = 3000) => request('questions/bank?limit=' + limit);

export const runPermutationUniformityExperiment = ({ samples = 9000, seed } = {}) => {
  const params = new URLSearchParams({ samples: String(samples) });
  if (seed != null) params.set('seed', String(seed));
  return request('experiments/permutation-uniformity?' + params.toString());
};

export const analyzeWollackCollusion = payload => request('collusion/wollack', payload);

export async function generateExam(payload, signal) {
  const data = await request('exams/generate', payload, { signal });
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
    actualMinDist: data.min_distance, targetD: payload.min_distance, matrixCells: payload.matrix_cells,
    seed: data.seed,
  };
}

export async function downloadExamPDF(examId) {
  const blob = await request('exams/export-pdf', { exam_id: examId }, { pdf: true });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = 'ExamGen-' + examId.slice(0, 8) + '.pdf';
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 30000);
}

export function fetchOptimizedSeating(rows, cols, broken, numCodes, radius, signal) {
  return request('seating/optimize', {
    rows, cols, radius, num_codes: numCodes,
    broken_seats: [...broken].map(key => key.split('-').map(Number)),
  }, { signal });
}

const normalize = code => code.toUpperCase().replace('Ã', 'A').replaceAll(' ', '').replace(/^MA/, '');

function mapGrade(row, exam) {
  const code = normalize(row.exam_code);
  const form = exam?.codes.find(c => normalize(c.codeId) === code);
  const printedKey = form?.answerKey ?? sampleKeys['MA' + code];
  const answers = [], key = [];
  row.answers.forEach((value, i) => {
    const item = form?.items[i];
    const pos = item ? item.origPos - 1 : i;
    const restore = letter => item ? 'ABCD'[item.option_order['ABCD'.indexOf(letter)]] : letter;
    answers[pos] = restore(value.trim().toUpperCase());
    key[pos] = restore(printedKey[i]);
  });
  return {
    studentId: row.student_id, roomId: row.room_id, examCode: row.exam_code,
    answers, key, responses: row.binary_responses, correctCount: row.correct_count, rawScore: row.score,
  };
}

export async function analyzeFile(file, exam, questions, roster, signal) {
  const text = (await file.text()).trim();
  const printed = !/^[{[]/.test(text) && text.split(/\r?\n/, 1)[0].split(',').some(s => s.replaceAll('"', '').trim() === 'exam_code');
  let rows, irt;
  if (printed) {
    const body = new FormData();
    body.append('file', file);
    if (exam) body.append('exam_id', exam.examId);
    const result = await request('grading/analyze-irt', body, { signal });
    rows = result.responses.map(row => mapGrade(row, exam));
    irt = result.irt;
    if (!exam) questions = [];
  } else {
    rows = parseScoresOrResponsesFile(text, questions.length);
    if (!rows.length) throw Error('Tệp không có dữ liệu điểm');
    if (rows.some(row => row.responses)) {
      if (!rows.every(row => row.responses)) throw Error('Thiếu ma trận trả lời của một số thí sinh');
      const result = await request('grading/analyze-irt', { response_matrix: rows.map(row => row.responses) }, { signal });
      irt = result.irt;
    }
  }
  const byId = new Map(roster.map(s => [s.studentId, s]));
  const students = rows.map((s, i) => {
    const known = byId.get(s.studentId);
    return { ...s, roomId: s.roomId || known?.roomId || 'P01', fullName: s.fullName || known?.fullName || s.studentId,
      sessionId: known?.sessionId || 'Đợt 1', theta: irt?.thetas[i] };
  });
  const items = irt?.items.map(({ a, b }, i) => ({
    id: 'Q' + (i + 1), ...questions[i], aParam: a, bParam: b,
  })) ?? [];
  return { ...summarizeResults(students, items), imported: true, irt, sample: printed && !exam };
}

export function assembleParallelExamsBackend(numForms = 2) {
  return request('exams/assemble-parallel', {
    num_forms: numForms,
    matrix_cells: [
      { topic: 'Tổ hợp & Hoán vị', level: 'Nhận biết', count: 2 },
      { topic: 'Lý thuyết Đồ thị', level: 'Thông hiểu', count: 2 },
      { topic: 'Logic & Chứng minh', level: 'Vận dụng', count: 2 },
    ],
    theta_grid: [-2, -1, 0, 1, 2], pool_limit: 200,
  });
}
