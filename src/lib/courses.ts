/** Comparar dos cursos: las mismas cuentas que comparar-cursos/cursos.py. */
import raw from '../data/cursos-demo.json';
import { escapeHtml, kpi, num, percent } from './format';
import { cells, scatter, signed, table, toNumber, type Choices, type View } from './paste';
import { mean, t95, variance } from './stats';
import type { Lang } from '../i18n/ui';

export const ways = ['ya_existian', 'sorteo', 'por_nota'] as const;
export type Way = (typeof ways)[number];
type Method = 'final' | 'avance' | 'ajustada';
const methods: Method[] = ['final', 'avance', 'ajustada'];
/** La que menos engaña en cada caso, según la simulación. */
const best: Record<Way, Method> = {
  ya_existian: 'avance',
  sorteo: 'ajustada',
  por_nota: 'ajustada',
};

export const coursesSample = (lang: Lang) =>
  [
    ...raw.actual.map((p) => [lang === 'es' ? 'Actual' : 'Current', p]),
    ...raw.nuevo.map((p) => [lang === 'es' ? 'Nuevo' : 'New', p]),
  ]
    .map(([g, p]) => `${g}  ${(p as number[]).map((v) => num(v, lang, 1)).join('  ')}`)
    .join('\n');

export interface Course {
  name: string;
  before: number[];
  after: number[];
}
/** Diferencia (segundo menos primero) y su intervalo al 95 %. */
export type Estimate = [number, number, number];

export function compare(a: Course, b: Course): Record<Method, Estimate> {
  const range = (d: number, e: number): Estimate => [d, d - e, d + e];
  const welch = (u: number[], v: number[]) => {
    const [p, q] = [variance(u) / u.length, variance(v) / v.length];
    const df = (p + q) ** 2 / (p ** 2 / (u.length - 1) + q ** 2 / (v.length - 1));
    return range(mean(v) - mean(u), p + q ? t95(df) * Math.sqrt(p + q) : 0);
  };
  const gain = (c: Course) => c.after.map((v, i) => v - c.before[i]!);
  let [xx, xy, yy] = [0, 0, 0];
  for (const c of [a, b]) {
    const [mx, my] = [mean(c.before), mean(c.after)];
    c.before.forEach((v, i) => {
      xx += (v - mx) ** 2;
      xy += (v - mx) * (c.after[i]! - my);
      yy += (c.after[i]! - my) ** 2;
    });
  }
  const [slope, dx] = [xy / xx, mean(b.before) - mean(a.before)];
  const [n, m] = [a.before.length, b.before.length];
  const s2 = Math.max(0, yy - slope * xy) / (n + m - 3);
  return {
    final: welch(a.after, b.after),
    avance: welch(gain(a), gain(b)),
    ajustada: range(
      mean(b.after) - mean(a.after) - slope * dx,
      t95(n + m - 3) * Math.sqrt(s2 * (1 / n + 1 / m + dx ** 2 / xx)),
    ),
  };
}

export function readCourses(text: string): Course[] | { line: number } {
  const groups = new Map<string, Course>();
  for (const [i, r] of cells(text).entries()) {
    // Un nombre con espacios ocupa varias celdas: las notas son siempre las dos últimas.
    const [x, y] = r.slice(-2).map(toNumber) as [number, number];
    if (r.length < 3 || Number.isNaN(x) || Number.isNaN(y)) {
      if (i === 0) continue;
      return { line: i + 1 };
    }
    const name = r.slice(0, -2).join(' ').slice(0, 30);
    const g = groups.get(name) ?? { name, before: [], after: [] };
    g.before.push(x);
    g.after.push(y);
    groups.set(name, g);
  }
  return [...groups.values()];
}

export function coursesView(lang: Lang, text: string, { how }: Choices): string | View {
  const es = lang === 'es';
  const got = readCourses(text);
  if (!Array.isArray(got))
    return es
      ? `Revisa la fila ${got.line}: debe llevar curso, nota antes y nota después.`
      : `Check row ${got.line}: it needs course, mark before and mark after.`;
  if (got.length !== 2)
    return es
      ? `Se comparan dos cursos y encontré ${got.length}. Revisa que el nombre esté escrito igual.`
      : `Two courses are compared and I found ${got.length}. Check that names are spelled the same.`;
  const [a, b] = got as [Course, Course];
  if (Math.min(a.before.length, b.before.length) < 5)
    return es
      ? 'Cada curso necesita al menos 5 estudiantes.'
      : 'Each course needs at least 5 students.';
  if (variance(a.before) + variance(b.before) === 0)
    return es
      ? 'Todos empezaron con la misma nota: no se puede ajustar.'
      : 'Everyone started with the same mark: it cannot be adjusted.';
  const e = compare(a, b);
  const way = (ways as readonly string[]).includes(how) ? (how as Way) : 'ya_existian';
  const use = best[way];
  const names: Record<Method, string> = es
    ? {
        final: 'Solo la nota final',
        avance: 'Cuánto avanzó cada uno',
        ajustada: 'A igual nota inicial',
      }
    : {
        final: 'Only the final mark',
        avance: 'How much each one gained',
        ajustada: 'At equal starting marks',
      };
  const real = (m: Method) => e[m][1] > 0 || e[m][2] < 0;
  const [d] = e[use];
  const ahead = mean(b.before) > mean(a.before);
  const fooled = real('final') && !real(use);
  const points = (v: number) => num(Math.abs(v), lang, 1);
  const insight = real(use)
    ? es
      ? `${b.name} termina ${points(d)} puntos ${d > 0 ? 'arriba' : 'abajo'} de ${a.name}, con una comparación justa.`
      : `${b.name} ends ${points(d)} points ${d > 0 ? 'above' : 'below'} ${a.name} in a fair comparison.`
    : fooled
      ? es
        ? `La nota final engaña: ${b.name} ya empezó ${ahead ? 'más arriba' : 'más abajo'}. No se puede afirmar que el método cambió algo.`
        : `The final mark is misleading: ${b.name} already started ${ahead ? 'higher' : 'lower'}. You cannot claim the method changed anything.`
      : es
        ? 'Con estos datos no se puede afirmar que un curso avanzó más que el otro.'
        : 'With this data you cannot claim one course improved more than the other.';
  const low = Math.min(0, ...methods.map((m) => e[m][1]));
  const high = Math.max(0, ...methods.map((m) => e[m][2]));
  const pad = (high - low) * 0.06 || 1;
  const pos = (v: number) => (((v - low + pad) / (high - low + 2 * pad)) * 100).toFixed(2);
  const ranges = `<ul class="ranges">${methods
    .map(
      (m) =>
        `<li${m === use ? ' class="use"' : ''}><span>${names[m]}</span><span class="rail"><i class="zero" style="left:${pos(0)}%"></i><i class="span" style="left:${pos(e[m][1])}%;right:${(100 - Number(pos(e[m][2]))).toFixed(2)}%"></i><i class="mid" style="left:${pos(e[m][0])}%"></i></span><strong>${e[m][0] > 0 ? '+' : ''}${signed(e[m][0], lang, 1)}<small>${signed(e[m][1], lang, 1)} ${es ? 'a' : 'to'} ${signed(e[m][2], lang, 1)}</small></strong></li>`,
    )
    .join(
      '',
    )}</ul><p class="small">${es ? 'Puntos de diferencia, con su intervalo al 95 %. La línea vertical es cero: sin diferencia. Resaltada, la comparación que conviene.' : 'Points of difference, with 95% interval. The vertical line is zero: no difference. Highlighted, the comparison to use.'}</p>`;
  const all = [...a.before, ...a.after, ...b.before, ...b.after];
  const [min, max] = [Math.min(...all), Math.max(...all)];
  const raw10 = (max - min) / 4;
  const size = 10 ** Math.floor(Math.log10(raw10 || 1));
  const step = [1, 2, 2.5, 5, 10].map((s) => s * size).find((s) => s >= raw10) ?? 1;
  const first = Math.floor(min / step) * step;
  const ticks = Array.from(
    { length: Math.ceil((max - first) / step) + 1 },
    (_, i) => first + i * step,
  );
  if (ticks.length < 2) ticks.push(first + step);
  const axis = { ticks, format: (v: number) => num(v, lang, step % 1 ? 1 : 0) };
  const wayNames: Record<Way, string> = es
    ? {
        ya_existian: 'Uno ya era mejor',
        sorteo: 'Al azar',
        por_nota: 'El método se dio a los de nota más baja',
      }
    : {
        ya_existian: 'One was already better',
        sorteo: 'At random',
        por_nota: 'The method went to the lowest marks',
      };
  return {
    insight,
    about: es
      ? `Al inicio, ${a.name} tenía ${num(mean(a.before), lang, 1)} de promedio y ${b.name}, ${num(mean(b.before), lang, 1)}.`
      : `At the start, ${a.name} averaged ${num(mean(a.before), lang, 1)} and ${b.name}, ${num(mean(b.before), lang, 1)}.`,
    kpis: [a, b]
      .map((c) =>
        kpi(
          escapeHtml(c.name),
          `${num(mean(c.before), lang, 1)} → ${num(mean(c.after), lang, 1)}`,
          es
            ? `${c.before.length} estudiantes, promedio antes y después`
            : `${c.before.length} students, average before and after`,
        ),
      )
      .join(''),
    cards: [
      { title: es ? 'Tres formas de comparar' : 'Three ways to compare', html: ranges },
      {
        title: es ? 'Cada estudiante' : 'Each student',
        html: `<p class="small"><span class="key round"></span>${escapeHtml(a.name)}<span class="key two round"></span>${escapeHtml(b.name)}</p>${scatter(
          {
            label: es
              ? 'Nota antes y después de cada estudiante'
              : 'Mark before and after for each student',
            x: { title: es ? 'Nota antes' : 'Mark before', ...axis },
            y: { title: es ? '↑ Nota después' : '↑ Mark after', ...axis },
            points: [a, b].flatMap((c, g) =>
              c.before.map((v, i) => ({
                x: v,
                y: c.after[i]!,
                second: g === 1,
                tip: `${c.name}: ${num(v, lang, 1)} → ${num(c.after[i]!, lang, 1)}`,
              })),
            ),
          },
        )}`,
      },
      {
        title: es ? '¿Cuántas veces engaña cada forma?' : 'How often does each way mislead?',
        wide: true,
        html: `${table(
          [
            es ? 'Cómo se formaron los cursos' : 'How the courses were formed',
            ...methods.map((m) => names[m]),
          ],
          ways.map((w) => ({
            mark: false,
            cells: [
              wayNames[w],
              ...methods.map((m) => {
                const v = percent(raw.sin_efecto[w][m], lang);
                return best[w] === m ? `<b>${v}</b>` : v;
              }),
            ],
          })),
        )}<p class="small">${es ? 'Veces que «ve» un efecto cuando el método no sirve para nada. Lo esperado es 5 %. Son 4.000 simulaciones por fila, con 30 estudiantes por curso.' : 'Times it “sees” an effect when the method does nothing. 5% is expected. 4,000 simulations per row, with 30 students per course.'}</p>`,
      },
    ],
  };
}
