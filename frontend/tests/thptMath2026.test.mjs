import test from 'node:test';
import assert from 'node:assert/strict';
import { THPT_MATH_2026_QUESTIONS as questions } from '../src/data/thptMath2026DemoData.js';
import { generateExamCodes } from '../src/core/assessmentCore.js';

test('2026 practice preset matches the three-part Mathematics structure and generates six codes', () => {
  assert.equal(questions.length, 22);
  assert.deepEqual(
    Object.fromEntries(['abcd', 'tf4', 'short'].map(mode => [mode, questions.filter(q => q.mode === mode).length])),
    { abcd: 12, tf4: 4, short: 6 },
  );
  assert.ok(questions.filter(q => q.mode === 'tf4').every(q => q.subStatements.length === 4 && q.subAnswers.length === 4));

  const generated = generateExamCodes(questions, 6, 12, 'latin');
  assert.equal(generated.codes.length, 6);
  assert.ok(generated.actualMinDist >= 12);
  assert.ok(generated.codes.every(code => code.items.length === 22));
});
