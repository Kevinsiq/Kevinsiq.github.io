/**
 * Isotipo de Kobalytics: la «K de datos» (asta, línea de tendencia que acaba en un
 * punto de dato y pierna). Geometría del manual de identidad, en un lienzo de 100×100.
 */
type P = readonly [number, number];

/** Polígono de una línea gruesa con puntas rectas y uniones en ángulo. */
function stroke(points: readonly P[], width: number): string {
  const left: P[] = [];
  const right: P[] = [];
  points.forEach((p, i) => {
    const normals: P[] = [];
    for (const [a, b] of [
      [points[i - 1], p],
      [p, points[i + 1]],
    ]) {
      if (!a || !b) continue;
      const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
      normals.push([-(b[1] - a[1]) / len, (b[0] - a[0]) / len]);
    }
    const first = normals[0]!;
    const second = normals[1] ?? first;
    const sum: P = [first[0] + second[0], first[1] + second[1]];
    const size = Math.hypot(sum[0], sum[1]);
    const m: P = [sum[0] / size, sum[1] / size];
    const reach = width / 2 / Math.max(m[0] * first[0] + m[1] * first[1], 0.2);
    left.push([p[0] + m[0] * reach, p[1] + m[1] * reach]);
    right.push([p[0] - m[0] * reach, p[1] - m[1] * reach]);
  });
  const all = [...left, ...right.reverse()];
  return `M${all.map(([x, y]) => `${x.toFixed(2)} ${y.toFixed(2)}`).join('L')}Z`;
}

export const mark = {
  radius: 14,
  /** Asta, tendencia y pierna: van del mismo color. */
  body: [
    'M22.7 18.6H36.6V81.7H22.7Z',
    stroke(
      [
        [42.31, 52.96],
        [52.66, 42.4],
        [61.17, 47.13],
        [68.65, 33.98],
      ],
      10.04,
    ),
    stroke(
      [
        [44.26, 54.51],
        [73.48, 78.44],
      ],
      11.4,
    ),
  ].join(''),
  dot: { cx: 73.4, cy: 26.6, r: 9.15 },
} as const;
