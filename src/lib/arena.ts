/**
 * Competencia de modelos de pronóstico: todos se prueban en fechas ya conocidas y gana el que
 * menos falla. Funciones puras, sin red. Comprobadas contra statsmodels.
 */

const sum = (v: number[]) => v.reduce((a, b) => a + b, 0);
const avg = (v: number[]) => sum(v) / v.length;
const median = (v: number[]) => {
  const s = [...v].sort((a, b) => a - b);
  const k = s.length >> 1;
  return s.length % 2 ? s[k]! : (s[k - 1]! + s[k]!) / 2;
};
const range = (n: number) => Array.from({ length: n }, (_, i) => i);
const grid = [0.05, 0.1, 0.2, 0.3, 0.5, 0.7, 0.9];

/** Suavizado exponencial con error cuadrático de un paso. `m` = 1: sin temporada. */
export function smooth(
  y: number[],
  m: number,
  [alpha, beta, gamma]: [number, number, number],
  phi: number,
) {
  const season = m > 1;
  const first = season ? y.slice(0, m) : y.slice(0, Math.min(5, y.length));
  let level = avg(first);
  let trend = season && beta > 0 ? (avg(y.slice(m, 2 * m)) - level) / m : 0;
  const s = season
    ? range(m).map((i) => (y[i]! - level + (y[i + m]! - avg(y.slice(m, 2 * m)))) / 2)
    : [0];
  let sse = 0;
  y.forEach((v, t) => {
    const k = season ? t % m : 0;
    const base = level + phi * trend;
    const e = v - base - s[k]!;
    sse += e * e;
    const next = alpha * (v - s[k]!) + (1 - alpha) * base;
    trend = beta * (next - level) + (1 - beta) * phi * trend;
    if (season) s[k] = gamma * (v - base) + (1 - gamma) * s[k]!;
    level = next;
  });
  const n = y.length;
  const forecast = (h: number) => {
    let damp = 0;
    return range(h).map((j) => {
      damp += phi ** (j + 1);
      return level + damp * trend + (season ? s[(n + j) % m]! : 0);
    });
  };
  return { sse, forecast };
}

function best(y: number[], m: number, betas: number[], gammas: number[], phi: number) {
  let top = smooth(y, m, [grid[0]!, betas[0]!, gammas[0]!], phi);
  for (const a of grid)
    for (const b of betas)
      for (const g of gammas) {
        const s = smooth(y, m, [a, b, g], phi);
        if (s.sse < top.sse) top = s;
      }
  return top;
}

/** Resuelve A·x = b (simétrica, con una pequeña penalización). */
function solve(A: number[][], b: number[]) {
  const n = b.length;
  const M = A.map((r, i) => [...r, b[i]!]);
  for (let c = 0; c < n; c++) {
    let p = c;
    for (let r = c + 1; r < n; r++) if (Math.abs(M[r]![c]!) > Math.abs(M[p]![c]!)) p = r;
    [M[c], M[p]] = [M[p]!, M[c]!];
    for (let r = c + 1; r < n; r++) {
      const f = M[r]![c]! / M[c]![c]!;
      for (let k = c; k <= n; k++) M[r]![k]! -= f * M[c]![k]!;
    }
  }
  const x = new Array<number>(n).fill(0);
  for (let r = n - 1; r >= 0; r--)
    x[r] = (M[r]![n]! - sum(range(n).map((k) => (k > r ? M[r]![k]! * x[k]! : 0)))) / M[r]![r]!;
  return x;
}
/** Regresión ridge sobre variables estandarizadas; el intercepto no se penaliza. */
export function ridge(X: number[][], y: number[], lambda: number) {
  const p = X[0]!.length;
  const mu = range(p).map((j) => avg(X.map((r) => r[j]!)));
  const sd = range(p).map((j) => Math.sqrt(avg(X.map((r) => (r[j]! - mu[j]!) ** 2))) || 1);
  const Z = X.map((r) => r.map((v, j) => (v - mu[j]!) / sd[j]!));
  const c = avg(y);
  const A = range(p).map((i) =>
    range(p).map((j) => sum(Z.map((r) => r[i]! * r[j]!)) + (i === j ? lambda : 0)),
  );
  const w = solve(
    A,
    range(p).map((j) => sum(Z.map((r, k) => r[j]! * (y[k]! - c)))),
  );
  return (r: number[]) => c + sum(r.map((v, j) => (w[j]! * (v - mu[j]!)) / sd[j]!));
}

export type ModelId = 'last' | 'season' | 'mean' | 'ses' | 'holt' | 'hw' | 'theta' | 'lags' | 'mix';
type Model = (y: number[], m: number, h: number) => number[];

const seasonIndex = (y: number[], m: number) => {
  // Promedio de lo que cada posición se aparta de la media de su ciclo.
  const cycles = Math.floor(y.length / m);
  const from = y.length - cycles * m;
  const dev = range(m).map(() => [] as number[]);
  for (let c = 0; c < cycles; c++) {
    const part = y.slice(from + c * m, from + (c + 1) * m);
    const a = avg(part);
    part.forEach((v, i) => dev[(from + i) % m]!.push(v - a));
  }
  return dev.map(avg);
};

const models: Record<Exclude<ModelId, 'mix'>, Model> = {
  last: (y, _m, h) => range(h).map(() => y.at(-1)!),
  season: (y, m, h) => range(h).map((j) => y[y.length - m + (j % m)]!),
  mean: (y, m, h) => {
    const a = avg(y.slice(-(m > 1 ? m : 4)));
    return range(h).map(() => a);
  },
  ses: (y, _m, h) => best(y, 1, [0], [0], 1).forecast(h),
  holt: (y, _m, h) => best(y, 1, [0.05, 0.1, 0.2, 0.4], [0], 0.9).forecast(h),
  hw: (y, m, h) => best(y, m, [0, 0.05, 0.1, 0.2], [0.05, 0.1, 0.2, 0.4], 0.95).forecast(h),
  theta: (y, m, h) => {
    const s = m > 1 ? seasonIndex(y, m) : [0];
    const d = y.map((v, t) => v - s[t % s.length]!);
    const n = d.length;
    const tm = (n - 1) / 2;
    const ym = avg(d);
    const slope = sum(d.map((v, t) => (t - tm) * (v - ym))) / sum(d.map((_, t) => (t - tm) ** 2));
    const level = best(d, 1, [0], [0], 1).forecast(1)[0]!;
    // Mitad de la pendiente histórica, como en el método theta clásico.
    return range(h).map((j) => level + (slope / 2) * (j + 1) + s[(n + j) % s.length]!);
  },
  lags: (y, m, h) => {
    const lags = m > 1 ? [1, 2, 3, m] : [1, 2, 3];
    const start = Math.max(...lags);
    const n = y.length;
    const row = (v: number[], t: number) => [
      ...lags.map((l) => v[t - l]!),
      t,
      ...(m > 1 && m <= 12 ? range(m - 1).map((k) => (t % m === k ? 1 : 0)) : []),
    ];
    const T = range(n - start).map((i) => i + start);
    const f = ridge(
      T.map((t) => row(y, t)),
      T.map((t) => y[t]!),
      Math.max(1, T.length * 0.05),
    );
    const v = [...y];
    for (let j = 0; j < h; j++) v.push(f(row(v, n + j)));
    return v.slice(n);
  },
};

const seasonal: ModelId[] = ['season', 'hw'];

export interface Ranked {
  id: ModelId;
  /** Error absoluto total sobre lo vendido en las pruebas (WAPE). */
  error: number;
}

/** Mínimo de datos para competir con al menos cinco pruebas. */
export const minimum = (m: number, h: number) => Math.max(2 * m + 2, 10) + h + 4;

export function compete(y: number[], m: number, h: number) {
  const ids = (Object.keys(models) as Exclude<ModelId, 'mix'>[]).filter(
    (id) => m > 1 || !seasonal.includes(id),
  );
  // Un pronóstico negativo de ventas no existe.
  const predict = (v: number[]) => {
    const all: Partial<Record<ModelId, number[]>> = {};
    for (const id of ids) all[id] = models[id](v, m, h).map((x) => Math.max(0, x));
    const strong = ids.filter((id) => !['last', 'season', 'mean'].includes(id));
    all.mix = range(h).map((j) => median(strong.map((id) => all[id]![j]!)));
    return all as Record<ModelId, number[]>;
  };
  // Pruebas: cortes hacia atrás; cada modelo solo ve lo anterior al corte.
  const min = Math.max(2 * m + 2, 10, Math.floor(y.length * 0.4));
  const step = m > 1 && m <= h ? m : 1;
  const cuts: number[] = [];
  for (let c = y.length - h; c >= min && cuts.length < 12; c -= step) cuts.push(c);
  if (cuts.length < 5) {
    cuts.length = 0;
    const low = Math.max(2 * m + 2, 10);
    for (let c = y.length - h; c >= low && cuts.length < 12; c--) cuts.push(c);
  }
  const tests = cuts.map((c) => ({ real: y.slice(c, c + h), all: predict(y.slice(0, c)) }));
  const total = sum(tests.map((t) => sum(t.real.map(Math.abs))));
  const miss = (id: ModelId, j?: number) =>
    tests.flatMap((t) =>
      j === undefined
        ? t.real.map((v, k) => Math.abs(v - t.all[id]![k]!))
        : [Math.abs(t.real[j]! - t.all[id]![j]!)],
    );
  const ranking: Ranked[] = [...ids, 'mix' as const]
    .map((id) => ({ id, error: sum(miss(id)) / total }))
    .sort((a, b) => a.error - b.error);
  const winner = ranking[0]!.id;

  // Rango conforme al 80 %: el error que no se superó en 8 de cada 10 pruebas.
  const cover = 0.8;
  const near = (j: number, skip = -1) =>
    range(h)
      .filter((k) => Math.abs(k - j) <= 1)
      .flatMap((k) => miss(winner, k).filter((_, i) => i !== skip))
      .sort((a, b) => a - b);
  const half = (v: number[]) => v[Math.min(v.length, Math.ceil((v.length + 1) * cover)) - 1]!;
  // Honestidad: el rango de cada prueba se arma sin usar esa misma prueba.
  const inside = tests.flatMap((t, i) =>
    t.real.map((v, j) => (Math.abs(v - t.all[winner]![j]!) <= half(near(j, i)) ? 1 : 0)),
  );
  const value = predict(y)[winner]!;
  return {
    ranking,
    winner,
    tests: tests.length,
    value,
    low: value.map((v, j) => Math.max(0, v - half(near(j)))),
    high: value.map((v, j) => v + half(near(j))),
    coverage: avg(inside),
  };
}
export type Arena = ReturnType<typeof compete>;

/** Ventas diarias reales (unidades) de una tienda británica: 18 jul – 4 dic 2011, Online Retail II. */
export const shopSeries = [
  12701, 28400, 15341, 19533, 8325, 0, 17569, 14271, 12637, 13224, 29683, 11165, 0, 19398, 11256,
  14223, 16125, 40092, 12162, 0, 5174, 12430, 15821, 12326, 36444, 11049, 0, 3172, 10173, 10461,
  24794, 34016, 10663, 0, 8075, 15527, 13698, 27328, 13151, 16763, 0, 6701, 0, 4207, 11542, 27850,
  15375, 0, 10863, 22266, 14451, 13731, 15979, 15989, 0, 20906, 16323, 35000, 13433, 27638, 14125,
  0, 8937, 29241, 42599, 19615, 32749, 19786, 0, 19424, 15238, 19505, 24026, 26957, 21646, 0, 8322,
  24553, 23016, 45854, 34513, 29636, 0, 7263, 24990, 26633, 16151, 17813, 17189, 0, 8649, 30056,
  26865, 18185, 40833, 24211, 0, 6953, 23661, 25608, 20101, 32418, 22966, 0, 19943, 15161, 16530,
  26592, 33435, 33416, 0, 23085, 16358, 21582, 36888, 37955, 23844, 0, 19610, 32050, 26773, 29010,
  30235, 20224, 0, 18457, 24494, 31596, 38287, 22812, 14142, 0, 10307, 27932, 25886, 24423, 24810,
  25524, 0, 11321,
];
