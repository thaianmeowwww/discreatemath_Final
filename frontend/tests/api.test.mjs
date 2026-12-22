// Start the project API on 127.0.0.1:8000 before running node --test tests/api.test.mjs.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { generateExam, fetchExam, importQuestions, analyzeFile, fetchOptimizedSeating, assembleParallelExamsBackend, analyzeWollackCollusion, runParallelAssemblyDemo, runPermutationUniformityExperiment } from '../src/services/api.js';
import { sampleKeys } from '../src/data/sampleKeys.js';
import { solveKingGraphSeating, generateExamCodes, parseScoresOrResponsesFile, parseStudentListFile } from '../src/core/assessmentCore.js';
import { parseUploadedExamFile, printTransparencyReportPDF } from '../src/utils/examExporter.js';
import { DISCRETE_MATH_QUESTIONS } from '../src/data/discreteMathDemoData.js';

const csv = text => new File([text], 'responses.csv', { type: 'text/csv' });
const fixture = name => readFileSync(new URL('../../data/' + name, import.meta.url), 'utf8').trim();

test('MPP experiment still computes all nine states when the API is unavailable', async () => {
  const online = await runPermutationUniformityExperiment({ samples: 9000, seed: 42 });
  assert.equal(online.source, 'backend');
  const originalFetch = globalThis.fetch;
  try {
    globalThis.fetch = async () => { throw new TypeError('Failed to fetch'); };
    const offline = await runPermutationUniformityExperiment({ samples: 9000, seed: 42 });
    assert.equal(offline.source, 'browser');
    assert.equal(offline.degrees_of_freedom, 8);
    assert.equal(offline.counts.reduce((sum, entry) => sum + entry.observed, 0), 9000);
    assert.deepEqual(offline.counts.map(x => x.permutation), online.counts.map(x => x.permutation));
    assert.ok(offline.p_value >= 0 && offline.p_value <= 1);
    assert.deepEqual(await runPermutationUniformityExperiment({ samples: 9000, seed: 42 }), offline);
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test('observer export reports the supplied measurements and handles a blocked popup', () => {
  let markup;
  const original = globalThis.window;
  try {
    globalThis.window = { open: () => ({ document: { open() {}, close() {}, write(html) { markup = html; } } }) };
    assert.equal(printTransparencyReportPDF({ roomName: 'P01', metrics: [['Tối ưu về số mã dùng', 'Chưa chứng nhận']] }), true);
    assert.match(markup, /P01/);
    assert.match(markup, /Chưa chứng nhận/);
    assert.match(markup, /Chưa có điểm để vẽ phổ điểm/);
    assert.doesNotMatch(markup, /Cân bằng đều|Đã xác thực/);
    globalThis.window = { open: () => null };
    assert.equal(printTransparencyReportPDF(), false);
  } finally {
    if (original === undefined) delete globalThis.window;
    else globalThis.window = original;
  }
});

test('sample keys match data/sample_keys.csv and the API grades every row', async () => {
  const keys = fixture('sample_keys.csv').split(/\r?\n/).slice(1);
  for (const line of keys) {
    const [id, ...answers] = line.split(',');
    assert.equal(sampleKeys[id], answers.join(''));
  }
  const text = fixture('responses_1000.csv');
  const result = await analyzeFile(csv(text), null, [], []);
  assert.equal(result.students.length, 1000);
  assert.equal(result.students[0].correctCount, 10);
  assert.equal(result.students.reduce((s, r) => s + r.rawScore, 0), 4933);
  const local = parseScoresOrResponsesFile(text, 20);
  result.students.forEach((s, i) => {
    assert.equal(s.studentId, local[i].studentId);
    assert.deepEqual(s.responses, local[i].responses);
    assert.equal(s.theta, result.irt.thetas[i]);
  });
  assert.equal(result.itemStats[0].aParam, result.irt.items[0].a);
});

test('new exam, immutable PDF, grading and canonical order across four permutations', async () => {
  const exam = await generateExam({ num_questions: 4, num_codes: 4, min_distance: 4,
    matrix_cells: [{ topic: 'Tổ hợp & Hoán vị', level: 'Nhận biết', count: 4 }] });
  assert.equal(exam.actualMinDist, 4);
  assert.equal(new Set(exam.codes.map(c => c.order.join())).size, 4);
  assert.deepEqual((await fetchExam(exam.examId)).codes, exam.codes);
  const pdf = await fetch('http://127.0.0.1:8000/api/v1/exams/export-pdf', {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ exam_id: exam.examId }),
  });
  assert.equal(pdf.status, 200);
  assert.equal(Buffer.from(await pdf.arrayBuffer()).subarray(0, 5).toString(), '%PDF-');
  const rows = ['exam_id,student_id,exam_code,q1,q2,q3,q4'];
  for (let i = 0; i < 32; i++) {
    const form = exam.codes[i % 4];
    const answers = form.items.map(item => {
      const q = exam.questions[item.origPos - 1];
      const orig = ('ABCD'.indexOf(q.answer) + ((i >> (item.origPos - 1)) & 1)) % 4;
      return 'ABCD'[item.option_order.indexOf(orig)];
    });
    rows.push([exam.examId, 'S' + i, form.codeId, ...answers].join(','));
  }
  const file = csv(rows.join('\n'));
  const data = await analyzeFile(file, exam, exam.questions, []);
  data.students.forEach((s, i) => {
    const expected = exam.questions.map((_, j) => 1 - ((i >> j) & 1));
    assert.deepEqual(s.responses, expected);
    assert.deepEqual(s.key, exam.questions.map(q => q.answer));
    assert.deepEqual(s.answers.map((a,j) => Number(a === s.key[j])), expected);
  });
  await assert.rejects(analyzeFile(file, null, exam.questions, []));
  const other = await generateExam({ num_questions: 4, num_codes: 4, exam_title: 'OTHER' });
  await assert.rejects(analyzeFile(file, other, other.questions, []), /exam_id/);
});

test('normal imports preserve quoted fields and require roster IDs', () => {
  const [student] = parseStudentListFile('room_id,full_name,student_id\nR1,"Nguyễn, An",001', 'P01', true);
  assert.deepEqual([student.studentId, student.roomId, student.fullName], ['001', 'R1', 'Nguyễn, An']);
  assert.throws(() => parseStudentListFile('sbd,ho_ten\n1,A\n1,B', 'P01', true), /trùng SBD/);
  const [question] = parseUploadedExamFile('bank.csv', 'CauHoi,A,B,C,D,DapAn,ChuDe\n"Số 1, hay 2?\nChọn 1.",1,2,,,A,Tổ hợp');
  assert.equal(question.content, 'Số 1, hay 2?\nChọn 1.');
  assert.deepEqual(question.options, ['1', '2']);
});

test('teacher demo verifies four codes, a 2 × 2 room and a 3/4 paper', async () => {
  const topic = 'Kiểm chứng 4 mã (kiểm thử tự động)';
  const questions = parseUploadedExamFile('demo_4_cau.csv', fixture('demo_4_cau.csv'))
    .map((question, index) => ({ ...question, topic, id: 'TEST-TEACHER-DEMO-' + (index + 1) }));
  const roster = parseStudentListFile(fixture('demo_4_thi_sinh.csv'), 'P01', true);
  await importQuestions(questions);
  const exam = await generateExam({
    exam_title: 'Kiểm chứng 4 mã', bank_scope: 'imported', seed: 42,
    matrix_cells: [
      { topic, level: 'Nhận biết', count: 2 },
      { topic, level: 'Thông hiểu', count: 2 },
    ],
    num_questions: 4, num_codes: 4, min_distance: 4,
  });
  assert.equal(exam.questions.length, 4);
  assert.deepEqual(exam.hammingMatrix, [[0, 4, 4, 4], [4, 0, 4, 4], [4, 4, 0, 4], [4, 4, 4, 0]]);
  const reopened = await fetchExam(exam.examId);
  assert.deepEqual(reopened.codes, exam.codes);

  const plan = await fetchOptimizedSeating(2, 2, new Set(), 4, 1);
  assert.equal(plan.lower_bound_clique, 4);
  assert.equal(plan.acr_percent, 0);
  assert.equal(plan.is_certified_optimal, true);
  const seating = solveKingGraphSeating(2, 2, 1, new Set(), roster, 4, plan);
  assert.equal(seating.roster.length, 4);
  assert.equal(new Set(seating.roster.map(student => student.codeName)).size, 4);

  const student = seating.roster.find(s => s.studentId === 'DEMO01');
  const code = reopened.codes.find(form => form.codeId === student.codeName);
  const header = 'exam_id,student_id,exam_code,q1,q2,q3,q4';
  const paper = id => csv(header + '\n' + [id, student.studentId, code.codeId, ...code.answerKey.slice(0, 3), ''].join(','));
  const graded = await analyzeFile(paper(exam.examId), reopened, reopened.questions, roster);
  assert.equal(graded.students[0].correctCount, 3);
  assert.equal(graded.students[0].rawScore, 7.5);
  assert.equal(graded.students[0].responses[code.order[3] - 1], 0);
  await assert.rejects(analyzeFile(paper('0'.repeat(64)), reopened, reopened.questions, roster), /exam_id/);
});

test('seating honors all four codes and rejects a palette of three', async () => {
  const plan = await fetchOptimizedSeating(5, 8, new Set(), 4, 1);
  const result = solveKingGraphSeating(5, 8, 1, new Set(), [], 4, plan);
  assert.deepEqual(result.colors, plan.seat_assignments);
  assert.deepEqual(Object.values(result.colorCounts), [10, 10, 10, 10]);
  assert.equal(result.acr, 0);
  await assert.rejects(fetchOptimizedSeating(2, 2, new Set(), 3, 1));
});

test('room with missing seats has the same exact clique locally and on the API', async () => {
  const missing = new Set(['0-0', '0-2', '1-1', '2-0', '2-2']);
  const plan = await fetchOptimizedSeating(3, 3, missing, 2, 1);
  const local = solveKingGraphSeating(3, 3, 1, missing, [], 2);
  assert.equal(plan.lower_bound_clique, 2);
  assert.equal(local.maxClique, 2);
  assert.equal(plan.is_certified_optimal, true);
  assert.equal(local.isOptimalCertified, true);
  const insufficient = solveKingGraphSeating(3, 3, 1, missing, [], 1);
  assert.equal(insufficient.maxClique, 2);
  assert.match(insufficient.error, /ít nhất 2 mã/);
});

test('binary and score-only imports never manufacture choices or item statistics', async () => {
  const text = 'sbd,responses\nA,1110\nB,0011\nC,1100\nD,0111';
  const data = await analyzeFile(csv(text), null, Array(4).fill({}), []);
  assert.equal(data.students[0].rawScore, 7.5);
  assert.equal(data.itemStats.length, 4);
  const collusion = await analyzeWollackCollusion({
    items: [[1.1, 0], [1.3, -0.2], [0.9, 0.3]],
    students: [
      { id: 'A', r: 0, c: 0, theta: 0, answers: ['A', 'B', 'C'], key: ['A', 'B', 'C'] },
      { id: 'B', r: 0, c: 1, theta: 0, answers: ['A', 'B', 'C'], key: ['A', 'B', 'C'] },
    ],
    alpha: 0.01, correction: 'bonferroni', max_chebyshev_dist: 1,
  });
  assert.equal(collusion.tested_edges, 1);
  assert.equal(collusion.correction, 'bonferroni');
  assert.ok(Array.isArray(collusion.flagged));
  const scores = await analyzeFile(csv('sbd,score10\nA,6'), null, [], []);
  assert.equal(scores.students[0].rawScore, 6);
  assert.equal(scores.itemStats.length, 0);
  assert.throws(() => parseScoresOrResponsesFile('sbd,responses\nA,10', 4));
});

test('mixed mode rejects impossible distance', () => {
  assert.equal(generateExamCodes(DISCRETE_MATH_QUESTIONS, 6, 20).feasible, false);
  assert.equal(generateExamCodes(DISCRETE_MATH_QUESTIONS, 6, 8).codes.length, 6);
});

test('parallel assembly returns two solved forms', async () => {
  const result = await assembleParallelExamsBackend(2);
  assert.equal(result.forms.length, 2);
  assert.equal(result.forms[0].length, 6);
});

test('parallel assembly distinguishes the HiGHS result from offline enumeration', async () => {
  const online = await runParallelAssemblyDemo();
  assert.equal(online.source, 'backend');
  assert.match(online.solver, /HiGHS-MILP/);
  const originalFetch = globalThis.fetch;
  try {
    globalThis.fetch = async () => { throw new TypeError('Failed to fetch'); };
    const offline = await runParallelAssemblyDemo();
    assert.equal(offline.source, 'browser');
    assert.equal(offline.mip_gap, null);
    assert.equal(offline.lower_bound, offline.upper_bound);
    assert.deepEqual(offline.forms.map(form => form.length), [6, 6]);
    assert.equal(new Set(offline.forms.flat()).size, 12);
    for (const form of offline.forms) {
      for (let cell = 1; cell <= 3; cell++) {
        assert.equal(form.filter(id => id.startsWith('DEMO-' + cell + '-')).length, 2);
      }
    }
    const deviation = Math.max(...offline.tif_by_form.flatMap(row => row.map((value, index) => Math.abs(value - offline.target_tif[index]))));
    assert.equal(offline.upper_bound, deviation);

    globalThis.fetch = async () => new Response(JSON.stringify({ detail: 'Không đủ câu hỏi.' }), { status: 400 });
    await assert.rejects(runParallelAssemblyDemo(), /Không đủ câu hỏi/);
  } finally {
    globalThis.fetch = originalFetch;
  }
});
