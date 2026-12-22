import test from 'node:test';
import assert from 'node:assert/strict';
import { makeReviewDemo, reviewOffline } from '../src/core/reviewDemo.js';
import { analyzeWollackCollusion } from '../src/services/api.js';

for (const correction of ['bonferroni', 'bh']) {
  test('Wollack demo agrees with API on screened pairs / ' + correction, async () => {
    const seats = Array.from({length:23}, (_, i) => ({r: Math.floor(i/6), c:i%6}));
    const input = {...makeReviewDemo(seats), correction, alpha:.01, max_chebyshev_dist:2};
    const local = reviewOffline(input);
    const api = await analyzeWollackCollusion(input);
    assert.equal(local.tested_edges, api.tested_edges);
    const pairs = result => result.flagged.map(x => [x.student_1,x.student_2,x.matches]);
    assert.deepEqual(pairs(local), pairs(api));
    assert.deepEqual(pairs(local), [['M01','M02',20]]);
  });
}

test('No comparisons outside the review radius', () => {
  assert.equal(makeReviewDemo([]), null);
  const data = makeReviewDemo([{r:0,c:0},{r:0,c:3}]);
  assert.equal(reviewOffline({...data, max_chebyshev_dist:2, alpha:.01, correction:'bh'}).tested_edges,0);
});
