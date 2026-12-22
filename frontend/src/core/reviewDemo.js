// Independent, anonymous demonstration. For all items a=1, b=0 and theta=0.
export function makeReviewDemo(roster) {
  if (roster.length < 2) return null;
  let state = 42;
  const random = () => (state = Math.imul(1664525, state) + 1013904223 >>> 0) / 2 ** 32;
  const key = Array.from({ length: 20 }, (_, i) => 'ABCD'[i % 4]);
  const students = roster.map(({ r, c }, i) => ({
    id: 'M' + String(i + 1).padStart(2, '0'), r, c, theta: 0, key,
    answers: key.map(k => random() < .5 ? k : 'ABCD'.replace(k, '')[Math.floor(random() * 3)]),
  }));
  const peer = students.findIndex((s, i) => students.slice(0, i).some(v =>
    Math.max(Math.abs(v.r-s.r), Math.abs(v.c-s.c)) <= 2));
  if (peer > 0) {
    const source = students.slice(0, peer).find(v =>
      Math.max(Math.abs(v.r-students[peer].r), Math.abs(v.c-students[peer].c)) <= 2);
    students[peer].answers = [...source.answers];
  }
  return { students, items: key.map(() => [1, 0]) };
}

// Normal upper tail approximation for the fixed demo model only.
function tail(z) {
  const x = Math.abs(z), t = 1 / (1 + .2316419 * x);
  if (x > 4) {
    // Continued fraction for the normal tail avoids loss of precision at large z.
    let denominator = x;
    for (let i = 24; i > 0; i--) denominator = x + i / denominator;
    const small = Math.exp(-x*x/2) / Math.sqrt(2*Math.PI) / denominator;
    return z < 0 ? 1-small : small;
  }
  const p = Math.exp(-x*x/2) / Math.sqrt(2*Math.PI) * t *
    (.319381530+t*(-.356563782+t*(1.781477937+t*(-1.821255978+t*1.330274429))));
  return z < 0 ? 1-p : p;
}

export function reviewOffline({ students, alpha, correction, max_chebyshev_dist }) {
  const tests = [];
  for (const [i, a] of students.entries()) {
    for (const b of students.slice(i+1)) {
      const dist = Math.max(Math.abs(a.r-b.r), Math.abs(a.c-b.c));
      if (dist > max_chebyshev_dist) continue;
      const matches = a.answers.filter((v,j) => v === b.answers[j]).length;
      const directions = [b,a].map(source => {
        const probs = source.answers.map((v,j) => v === source.key[j] ? .5 : 1/6);
        const expected = probs.reduce((s,p)=>s+p,0);
        const variance = probs.reduce((s,p)=>s+p*(1-p),0);
        return {expected_matches:expected, omega:(matches-expected)/Math.sqrt(variance)};
      });
      const best = directions.sort((u,v)=>v.omega-u.omega)[0];
      tests.push({student_1:a.id, student_2:b.id, chebyshev_dist:dist, matches, ...best,
        p_value:Math.min(1,2*tail(best.omega))});
    }
  }
  tests.sort((u,v)=>u.p_value-v.p_value);
  let bound = 1;
  for (let i=tests.length-1; i>=0; i--) {
    const divisor = correction === 'bh' ? i+1 : 1;
    bound = Math.min(bound, tests[i].p_value * tests.length / divisor);
    tests[i].p_adjusted = bound;
  }
  return {tested_edges:tests.length, flagged:tests.filter(t=>t.p_adjusted<=alpha),alpha,correction,offline:true};
}

