import test from 'node:test';
import assert from 'node:assert/strict';
import { generateExamCodes } from '../src/core/assessmentCore.js';
import { THPT_MATH_2026_QUESTIONS as questions } from '../src/data/thptMath2026DemoData.js';
import { buildStudentMockQuestions, countAnsweredMockUnits, scoreStudentMock } from '../src/core/studentAssessment.js';

test('student mock follows the generated code and keeps all three exam parts', () => {
  const generated = generateExamCodes(questions, 4, 8, 'latin');
  assert.equal(generated.codes.length, 4);
  const code = generated.codes[2];
  const mock = buildStudentMockQuestions({ isDemo: true, assignedCode: code, baseQuestions: questions });

  assert.equal(mock.length, 22);
  assert.deepEqual(
    Object.fromEntries(['abcd', 'tf4', 'short'].map(mode => [mode, mock.filter(item => item.mode === mode).length])),
    { abcd: 12, tf4: 4, short: 6 },
  );
  assert.deepEqual(mock.map(item => item.id), code.items.map(item => item.id));
  assert.ok(mock.filter(item => item.mode === 'tf4').every(item => item.statements.length === 4));
});

test('student mock grades MCQ, each true-false statement, and short answers', () => {
  const [code] = generateExamCodes(questions, 1, 1, 'latin').codes;
  const mock = buildStudentMockQuestions({ isDemo: true, assignedCode: code, baseQuestions: questions });
  const answers = Object.fromEntries(mock.map((question, index) => [index,
    question.mode === 'abcd' ? ['A', 'B', 'C', 'D'].indexOf(question.correctLetter)
      : question.mode === 'tf4' ? Object.fromEntries(question.correctSubAnswers.map((answer, subIndex) => [subIndex, answer]))
        : question.correctAnswer.replace('.', ','),
  ]));

  const result = scoreStudentMock(mock, answers);
  assert.equal(countAnsweredMockUnits(mock, answers), 34);
  assert.deepEqual([result.correct, result.total, result.score10], [34, 34, 10]);

  const tfIndex = mock.findIndex(question => question.mode === 'tf4');
  const changed = { ...answers, [tfIndex]: { ...answers[tfIndex], 0: answers[tfIndex][0] === 'Đúng' ? 'Sai' : 'Đúng' } };
  const partial = scoreStudentMock(mock, changed);
  assert.deepEqual([partial.correct, partial.total], [33, 34]);
});
