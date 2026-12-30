/** Fiabilidad y temas de un cuestionario: las mismas cuentas que analisis-cuestionario/cuestionario.py. */
import raw from '../data/cuestionario-demo.json';
import { escapeHtml, kpi, num } from './format';
import { cells, signed, table, toNumber, type Choices, type View } from './paste';
import { corr, eigen, fQuantile, mean, normals, variance } from './stats';
import type { Lang } from '../i18n/ui';

export const scaleSample = () => raw.map((r) => [...r].join('  ')).join('\n');

type Matrix = number[][];
const column = (x: Matrix, j: number) => x.map((r) => r[j]!);
const keep = (x: Matrix, js: number[]) => x.map((r) => js.map((j) => r[j]!));
const sums = (x: Matrix) => x.map((r) => r.reduce((a, b) => a + b, 0));

export function alpha(x: Matrix) {
  const k = x[0]!.length;
  const parts = x[0]!.reduce((s, _, j) => s + variance(column(x, j)), 0);
  return (k / (k - 1)) * (1 - parts / variance(sums(x)));
}
/** Intervalo de Feldt al 95 %. */
export function alphaRange(x: Matrix): [number, number] {
  const [n, k] = [x.length, x[0]!.length];
  const f = (p: number) => 1 - (1 - alpha(x)) * fQuantile(p, n - 1, (n - 1) * (k - 1));
  return [f(0.975), f(0.025)];
}
const correlations = (x: Matrix) => {
  // Cada columna estandarizada una sola vez: con tablas grandes ahorra segundos.
  const z = x[0]!.map((_, j) => {
    const c = column(x, j);
    const m = mean(c);
    const size = Math.sqrt(c.reduce((s, v) => s + (v - m) ** 2, 0)) || 1;
    return Float64Array.from(c, (v) => (v - m) / size);
  });
  const r = z.map(() => new Array<number>(z.length).fill(1));
  for (let a = 0; a < z.length; a++)
    for (let b = 0; b < a; b++) {
      const [u, v] = [z[a]!, z[b]!];
      let s = 0;
      for (let i = 0; i < u.length; i++) s += u[i]! * v[i]!;
      r[a]![b] = s;
      r[b]![a] = s;
    }
  return r;
};

/** Omega con un solo factor (ejes principales). Con menos de tres preguntas no se puede calcular. */
export function omega(x: Matrix) {
  const r = correlations(x);
  const k = r.length;
  if (k < 3) return null;
  // Arranque: la mayor correlación de cada pregunta. Llega al mismo punto que el de Python.
  let h = r.map((row, i) => Math.max(...row.map((v, j) => (i === j ? 0 : Math.abs(v)))));
  let load = h.map(() => 1);
  for (let t = 0; t < 3000; t++) {
    // Mayor valor propio por potencias, desde el resultado anterior. Sumar 1 los hace todos positivos.
    let top = 0;
    for (let step = 0; step < 15; step++) {
      const next = r.map((row, i) =>
        row.reduce((s, v, j) => s + (i === j ? h[i]! + 1 : v) * load[j]!, 0),
      );
      top = Math.hypot(...next);
      load = next.map((v) => v / top);
    }
    const next = load.map((v) => v * v * Math.max(0, top - 1));
    const moved = Math.max(...next.map((v, i) => Math.abs(v - h[i]!)));
    h = next;
    if (moved < 1e-10) {
      load = load.map((v) => v * Math.sqrt(Math.max(0, top - 1)));
      break;
    }
    if (t === 2999) return null;
  }
  if (h.some((v) => v > 1)) return null;
  const s = load.reduce((a, b) => a + b, 0) ** 2;
  return s / (s + h.reduce((a, v) => a + 1 - v, 0));
}

/** Análisis paralelo: temas que pesan más de lo que daría el azar. */
export function countThemes(x: Matrix, rounds = 100) {
  const [n, k] = [x.length, x[0]!.length];
  const real = eigen(correlations(x), false).values;
  const draw = normals(1);
  const chance = Array.from({ length: rounds }, () => {
    const z = Array.from({ length: n }, () => Array.from({ length: k }, draw));
    return eigen(correlations(z), false).values;
  });
  const limit = (i: number) =>
    chance.map((v) => v[i]!).sort((a, b) => a - b)[Math.floor(rounds * 0.95)]!;
  let themes = 0;
  while (themes < k && real[themes]! > limit(themes)) themes++;
  return Math.max(1, themes);
}

/** Tema de cada pregunta: componentes principales con giro varimax. */
export function assign(x: Matrix, k: number) {
  const e = eigen(correlations(x));
  const load = e.vectors.map((v) => v.slice(0, k).map((c, j) => c * Math.sqrt(e.values[j]!)));
  const n = load.length;
  for (let t = 0; t < 100; t++)
    for (let a = 0; a < k; a++)
      for (let b = a + 1; b < k; b++) {
        let [su, sz, uz, uu, zz] = [0, 0, 0, 0, 0];
        for (const l of load) {
          const u = l[a]! ** 2 - l[b]! ** 2;
          const z = 2 * l[a]! * l[b]!;
          su += u;
          sz += z;
          uz += u * z;
          uu += u * u;
          zz += z * z;
        }
        const g = Math.atan2(2 * uz - (2 * su * sz) / n, uu - zz - (su * su - sz * sz) / n) / 4;
        for (const l of load) {
          const [p, q] = [l[a]!, l[b]!];
          l[a] = p * Math.cos(g) + q * Math.sin(g);
          l[b] = q * Math.cos(g) - p * Math.sin(g);
        }
      }
  const theme = load.map((l) => l.reduce((m, v, j) => (Math.abs(v) > Math.abs(l[m]!) ? j : m), 0));
  // Se numeran en el orden en que aparecen.
  const seen = [...new Set(theme)];
  return theme.map((v) => seen.indexOf(v));
}

export function readScale(text: string) {
  let rows = cells(text);
  if (!rows.length) return null;
  const width = rows[0]!.length;
  let names: string[] = [];
  // Títulos: una primera fila sin números. Nombres: una primera columna sin números.
  if (rows[0]!.every((c) => Number.isNaN(toNumber(c)))) {
    names = rows[0]!;
    rows = rows.slice(1);
  }
  const from = rows.length && rows.every((r) => Number.isNaN(toNumber(r[0]!))) ? 1 : 0;
  const body = rows.map((r) => r.slice(from, width).map(toNumber));
  const k = width - from;
  const x = body.filter((r) => r.length === k && !r.some(Number.isNaN));
  return {
    x,
    skipped: body.length - x.length,
    names: Array.from({ length: k }, (_, j) => names[j + from]?.slice(0, 40) || String(j + 1)),
  };
}

export function scaleView(lang: Lang, text: string, { flip, drop }: Choices): string | View {
  const es = lang === 'es';
  const data = readScale(text);
  if (!data || data.x.length < 10 || data.names.length < 3)
    return es
      ? 'Pega al menos 10 personas completas y 3 preguntas: una persona por fila, solo números.'
      : 'Paste at least 10 complete people and 3 questions: one person per row, numbers only.';
  if (data.x.length > 2000 || data.names.length > 40)
    return es
      ? 'Aquí caben hasta 2.000 personas y 40 preguntas.'
      : 'Up to 2,000 people and 40 questions fit here.';
  const flat = data.x.flat();
  const ends = flat.reduce((a, b) => Math.min(a, b)) + flat.reduce((a, b) => Math.max(a, b));
  const x = data.x.map((r) => r.map((v, j) => (flip.has(j) ? ends - v : v)));
  const used = data.names.map((_, j) => j).filter((j) => !drop.has(j));
  const flatItem = used.find((j) => variance(column(x, j)) === 0);
  if (flatItem !== undefined)
    return es
      ? `Todos respondieron lo mismo en la pregunta ${data.names[flatItem]}. Quítala de la tabla.`
      : `Everyone gave the same answer to question ${data.names[flatItem]}. Remove it from the table.`;
  if (used.length < 3)
    return es ? 'Deja al menos tres preguntas.' : 'Keep at least three questions.';
  const y = keep(x, used);
  const total = sums(y);
  const a = alpha(y);
  const range = alphaRange(y);
  const themes = countThemes(
    y,
    Math.min(100, Math.max(20, Math.ceil(2e7 / (y.length * used.length ** 2)))),
  );
  const theme = themes > 1 ? assign(y, themes) : used.map(() => 0);
  const groups = [...new Set(theme)].map((g) => used.filter((_, i) => theme[i] === g));
  /** Cada pregunta se compara con las demás de su mismo tema. */
  const fit = new Map(
    used.map((j, i) => {
      const mates = groups[theme[i]!]!.filter((m) => m !== j);
      const rest = mates.length ? sums(keep(x, mates)) : total.map((t, p) => t - x[p]![j]!);
      return [j, corr(column(x, j), rest)] as const;
    }),
  );
  const reversed = used.filter((j) => (fit.get(j) ?? 0) < -0.2);
  const loose = used.filter((j) => Math.abs(fit.get(j) ?? 0) <= 0.2);
  const name = (j: number) => data.names[j]!;
  const word = (v: number) =>
    v >= 0.8
      ? es
        ? 'buena'
        : 'good'
      : v >= 0.7
        ? es
          ? 'aceptable'
          : 'acceptable'
        : es
          ? 'baja'
          : 'low';
  const insight = reversed.length
    ? es
      ? `La pregunta ${name(reversed[0]!)} parece redactada al revés. Inviértela.`
      : `Question ${name(reversed[0]!)} seems worded the other way round. Reverse it.`
    : loose.length
      ? es
        ? `La pregunta ${name(loose[0]!)} no va con las demás. Prueba a quitarla.`
        : `Question ${name(loose[0]!)} does not go with the rest. Try removing it.`
      : themes > 1
        ? es
          ? `Tu cuestionario mide ${themes} temas, no uno. Calcula cada uno por separado.`
          : `Your questionnaire measures ${themes} themes, not one. Score each one separately.`
        : es
          ? `Las preguntas van juntas y la fiabilidad es ${word(a)}.`
          : `The questions go together and reliability is ${word(a)}.`;
  const box = (kind: 'flip' | 'drop', j: number, on: boolean, label: string) =>
    `<input type="checkbox" data-${kind}="${j}" aria-label="${escapeHtml(`${label} ${name(j)}`)}"${on ? ' checked' : ''}/>`;
  const wOf = (js: number[]) => omega(keep(x, js));
  const w = wOf(used);
  const skip = data.skipped
    ? es
      ? ` No usé ${data.skipped} ${data.skipped === 1 ? 'fila incompleta' : 'filas incompletas'}.`
      : ` I left out ${data.skipped} incomplete ${data.skipped === 1 ? 'row' : 'rows'}.`
    : '';
  return {
    insight,
    about:
      (es
        ? 'Una fiabilidad alta dice que las respuestas son consistentes. No prueba que midan lo que tú crees.'
        : 'High reliability says the answers are consistent. It does not prove they measure what you think.') +
      skip,
    kpis: [
      kpi(
        es ? 'Personas' : 'People',
        num(y.length, lang),
        es ? `y ${used.length} preguntas` : `and ${used.length} questions`,
      ),
      kpi(
        es ? 'Alfa de Cronbach' : 'Cronbach’s alpha',
        signed(a, lang),
        `${signed(range[0], lang)} ${es ? 'a' : 'to'} ${signed(range[1], lang)} (95${es ? ' ' : ''}%)`,
      ),
      kpi(
        es ? 'Omega' : 'Omega',
        signed(w, lang),
        themes > 1
          ? es
            ? 'supone un solo tema: mira cada uno'
            : 'assumes one theme: see each one'
          : es
            ? 'no exige que todas pesen igual'
            : 'does not require equal weights',
      ),
      kpi(
        es ? 'Temas que mide' : 'Themes it measures',
        String(themes),
        es ? 'más de lo que daría el azar' : 'beyond what chance would give',
      ),
    ].join(''),
    cards: [
      {
        title: es ? 'Cada pregunta' : 'Each question',
        html: table(
          es
            ? ['Pregunta', 'Tema', 'Va con su tema', 'Invertir', 'Quitar']
            : ['Question', 'Theme', 'Fits its theme', 'Reverse', 'Remove'],
          data.names.map((_, j) => ({
            mark: reversed.includes(j) || loose.includes(j),
            cells: [
              escapeHtml(name(j)),
              drop.has(j) ? '–' : String(theme[used.indexOf(j)]! + 1),
              drop.has(j) ? '–' : signed(fit.get(j)!, lang),
              box('flip', j, flip.has(j), es ? 'Invertir la pregunta' : 'Reverse question'),
              box('drop', j, drop.has(j), es ? 'Quitar la pregunta' : 'Remove question'),
            ],
          })),
        ),
      },
      {
        title: es ? 'Cada tema por separado' : 'Each theme on its own',
        html: table(
          es ? ['Tema', 'Preguntas', 'Alfa', 'Omega'] : ['Theme', 'Questions', 'Alpha', 'Omega'],
          groups.map((js, g) => ({
            mark: false,
            cells: [
              String(g + 1),
              js.map((j) => escapeHtml(name(j))).join(', '),
              js.length > 1 ? signed(alpha(keep(x, js)), lang) : '–',
              signed(wOf(js), lang),
            ],
          })),
        ),
      },
    ],
  };
}
