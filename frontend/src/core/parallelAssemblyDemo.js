// Four illustrative items per blueprint cell. The two forms each take two.
const demoCells = [
  [[0.9, -0.8], [1.1, -0.5], [1.3, 0.0], [1.0, 0.3]],
  [[1.2, -0.6], [0.8, 0.0], [1.4, 0.4], [1.0, 0.7]],
  [[0.9, -0.2], [1.1, 0.5], [1.2, 0.8], [1.5, 1.1]],
];

export const assemblyThetaGrid = [-2, -1, 0, 1, 2];

export function assembleParallelExamsDemo() {
  const cells = demoCells.map((cell, group) => cell.map(([a, b], index) => ({
    id: `DEMO-${group + 1}-${index + 1}`,
    info: assemblyThetaGrid.map(theta => {
      const p = 1 / (1 + Math.exp(-a * (theta - b)));
      return a * a * p * (1 - p);
    }),
  })));
  const sumInfo = items => assemblyThetaGrid.map((_, m) => items.reduce((sum, item) => sum + item.info[m], 0));
  const target = sumInfo(cells.flat()).map(value => value / 2);
  const splits = cells.map(cell => cell.flatMap((first, i) => cell.slice(i + 1).map(second => ({
    left: [first, second], right: cell.filter(item => item !== first && item !== second),
  }))));
  let best;
  for (const first of splits[0]) {
    for (const second of splits[1]) {
      for (const third of splits[2]) {
        const forms = [[...first.left, ...second.left, ...third.left], [...first.right, ...second.right, ...third.right]];
        const tifs = forms.map(sumInfo);
        const deviation = Math.max(...tifs.flatMap(tif => tif.map((value, i) => Math.abs(value - target[i]))));
        if (!best || deviation < best.deviation) best = { forms, tifs, deviation };
      }
    }
  }
  return {
    source: 'browser', solver: 'Vét cạn trên 12 câu mẫu', forms: best.forms.map(form => form.map(item => item.id)),
    theta_grid: assemblyThetaGrid, target_tif: target, tif_by_form: best.tifs,
    lower_bound: best.deviation, upper_bound: best.deviation, mip_gap: null,
  };
}
