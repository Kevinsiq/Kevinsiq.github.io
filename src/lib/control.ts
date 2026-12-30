/** Control de calidad de laboratorio: las mismas reglas que control-calidad/reglas.py. */
import raw from '../data/control-demo.json';

export const RULES = ['1-3s', '2-2s', 'R-4s', '4-1s', '10x'] as const;
export type Rule = (typeof RULES)[number];
export interface Level {
  mean: number;
  sd: number;
}
export interface Day {
  label: string;
  values: number[];
}
export const sampleDays: Day[] = raw.ejemplo.map((values, i) => ({
  label: String(i + 1),
  values,
}));
export const sampleLevels: Level[] = raw.niveles.map(([mean, sd]) => ({ mean: mean!, sd: sd! }));
export const simulation = raw.simulacion;
export const MAX_DAYS = 400;

export const readNumber = (t: string) =>
  /^[-+]?\d+([.,]\d+)?$/.test(t.trim()) ? Number(t.trim().replace(',', '.')) : NaN;

/** Lee «día, nivel 1, nivel 2» separado por tabulación, punto y coma o espacios. Devuelve la línea con error si la hay. */
export function readDays(text: string): Day[] | { line: number } {
  const lines = text.split(/\r?\n/);
  const days: Day[] = [];
  let width = 0;
  for (const [i, line] of lines.entries()) {
    if (!line.trim()) continue;
    const cells = (
      /[\t;]/.test(line)
        ? line.split(/[\t;]/)
        : /\s/.test(line.trim())
          ? line.trim().split(/,?\s+/)
          : line.split(',')
    ).map((c) => c.trim());
    while (cells.length > 2 && cells.at(-1) === '') cells.pop();
    const values = cells.slice(1).map(readNumber);
    // Solo la primera línea puede ser un encabezado.
    if (days.length === 0 && i === lines.findIndex((l) => l.trim()) && values.every(Number.isNaN)) {
      if (cells.length > 1) continue;
    }
    width ||= values.length;
    if (
      values.length < 1 ||
      values.length > 2 ||
      values.length !== width ||
      values.some(Number.isNaN)
    )
      return { line: i + 1 };
    days.push({ label: cells[0]!.slice(0, 20) || String(days.length + 1), values });
  }
  return days;
}

/** Media y desviación de cada control con los primeros `n` días. */
export function levelsFrom(days: Day[], n = 20): Level[] {
  const base = days.slice(0, n);
  return (base[0]?.values ?? []).map((_, k) => {
    const v = base.map((d) => d.values[k]!);
    const mean = v.reduce((s, x) => s + x, 0) / v.length;
    return { mean, sd: Math.sqrt(v.reduce((s, x) => s + (x - mean) ** 2, 0) / (v.length - 1)) };
  });
}

export interface Checked extends Day {
  z: number[];
  broken: Rule[];
  /** Pasa de 2 DE, pero ninguna regla de rechazo se rompe. */
  warning: boolean;
}

export function check(days: Day[], levels: Level[]): Checked[] {
  const z = days.map((d) => d.values.map((v, k) => (v - levels[k]!.mean) / levels[k]!.sd));
  /** `n` resultados seguidos del mismo lado: en un control, o repartidos entre los dos. */
  const run = (t: number, cut: number, n: number) =>
    [1, -1].some((side) => {
      const last = (days: number, ok: (row: number[]) => boolean) =>
        t + 1 >= days && z.slice(t + 1 - days, t + 1).every(ok);
      return (
        z[t]!.some((_, k) => last(n, (row) => row[k]! * side > cut)) ||
        (z[t]!.length === 2 && last(n / 2, (row) => row.every((v) => v * side > cut)))
      );
    });
  return days.map((d, t) => {
    const now = z[t]!;
    const broken = RULES.filter((r) =>
      ({
        '1-3s': () => now.some((v) => Math.abs(v) > 3),
        '2-2s': () => run(t, 2, 2),
        'R-4s': () => now.some((v) => v > 2) && now.some((v) => v < -2),
        '4-1s': () => run(t, 1, 4),
        '10x': () => run(t, 0, 10),
      })[r](),
    );
    return { ...d, z: now, broken, warning: !broken.length && now.some((v) => Math.abs(v) > 2) };
  });
}

/** 1-3s y R-4s apuntan a un error suelto; las demás, a un corrimiento que sigue ahí. */
export const drifts = (rules: Rule[]) => rules.some((r) => r !== '1-3s' && r !== 'R-4s');
