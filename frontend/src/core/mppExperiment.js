import { countDerangements } from './assessmentCore.js';

const states = ['2143', '2341', '2413', '3142', '3412', '3421', '4123', '4312', '4321'];

// This demo uses q = 4, so all recurrence counts fit in ordinary integers.
export function runLocalMppExperiment({ samples = 9000, seed = globalThis.crypto.getRandomValues(new Uint32Array(1))[0] } = {}) {
  if (!Number.isInteger(samples) || samples < 45 || samples > 100000) {
    throw Error('Cần từ 45 đến 100.000 mẫu cho kiểm định MPP.');
  }
  // Mix both halves so seeds from the API (up to 53 bits) can be reused here.
  let state = (seed ^ Math.floor(seed / 2 ** 32)) >>> 0;
  function below(bound) {
    const limit = 2 ** 32 - (2 ** 32 % bound);
    let value;
    do {
      state = (state + 0x6d2b79f5) >>> 0;
      let z = Math.imul(state ^ (state >>> 15), state | 1);
      z ^= z + Math.imul(z ^ (z >>> 7), z | 61);
      value = (z ^ (z >>> 14)) >>> 0;
    } while (value >= limit);
    return value % bound;
  }

  const counts = new Map(states.map(permutation => [permutation, 0]));
  const derangements = Array.from({ length: 5 }, (_, q) => countDerangements(q));
  for (let trial = 0; trial < samples; trial++) {
    const answer = [1, 2, 3, 4];
    const active = [0, 1, 2, 3];
    while (active.length >= 2) {
      const u = active.length;
      const i = active.pop();
      const partner = below(u - 1);
      const j = active[partner];
      [answer[i], answer[j]] = [answer[j], answer[i]];
      if (below(derangements[u]) < (u - 1) * derangements[u - 2]) {
        active[partner] = active[active.length - 1];
        active.pop();
      }
    }
    const key = answer.join('');
    const previous = counts.get(key);
    if (previous === undefined) throw Error('MPP trả về kết quả không phải mất thứ tự.');
    counts.set(key, previous + 1);
  }

  const expected = samples / states.length;
  const chiSquare = [...counts.values()].reduce((sum, count) => sum + (count - expected) ** 2 / expected, 0);
  // The chi-square survival function for 8 degrees of freedom.
  const t = chiSquare / 2;
  const pValue = Math.exp(-t) * (1 + t + t ** 2 / 2 + t ** 3 / 6);
  return {
    source: 'browser', q: 4, samples, seed, states: states.length,
    chi_square: chiSquare, degrees_of_freedom: states.length - 1, p_value: Math.min(1, pValue),
    counts: [...counts].map(([permutation, observed]) => ({ permutation, observed })),
  };
}
