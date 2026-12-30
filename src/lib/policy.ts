/** Textos y dibujo del demo de causa y efecto (causa-efecto/modelo.py). */
import raw from '../data/tabaco-demo.json';
import { kpi, num } from './format';
import type { Lang } from '../i18n/ui';

export const methods = ['antes', 'promedio', 'sintetica'] as const;
export type Method = (typeof methods)[number];

const FIRST = 1970;
const TAX = 1988;
const SPLIT = TAX - FIRST + 1;
const { california } = raw;
const mean = (v: number[]) => v.reduce((s, x) => s + x, 0) / v.length;
const before = mean(california.slice(0, SPLIT));
/** Qué habría pasado sin el impuesto, según cada método. */
const without: Record<Method, number[]> = {
  antes: california.map(() => before),
  promedio: raw.promedio.map((v) => v + before - mean(raw.promedio.slice(0, SPLIT))),
  sintetica: raw.sintetica,
};
const r = raw.resultados;
const effect: Record<Method, number> = {
  antes: r.antes_y_despues,
  promedio: r.diferencia_en_diferencias,
  sintetica: r.efecto_promedio_1989_2000,
};

export const methodText: Record<Lang, Record<Method, [string, string]>> = {
  es: {
    antes: [
      'Antes y después',
      'Compara California consigo misma. Falla porque el consumo ya venía bajando: le regala al impuesto una caída que iba a ocurrir igual.',
    ],
    promedio: [
      'Contra el promedio de otros estados',
      'Mejora, pero antes de 1988 los otros estados no se movían como California. Si no se parecían antes, tampoco sirven de espejo después.',
    ],
    sintetica: [
      'Contra una California sintética',
      'Mezcla los estados que mejor copian a California durante 19 años. Como antes iban juntas, la separación de después sí dice algo.',
    ],
  },
  en: {
    antes: [
      'Before and after',
      'Compares California with itself. It fails because consumption was already falling: it credits the tax with a drop that was coming anyway.',
    ],
    promedio: [
      'Against the average of other states',
      'Better, but before 1988 the other states did not move like California. If they were not alike before, they are no mirror afterwards.',
    ],
    sintetica: [
      'Against a synthetic California',
      'Blends the states that best copy California over 19 years. Since they moved together before, the split afterwards does mean something.',
    ],
  },
};

const W = 760;
const H = 330;
const [L, R, T, B] = [58, 12, 26, 40];
const x = (i: number) => L + (i / (california.length - 1)) * (W - L - R);
const path = (v: number[], y: (n: number) => number) =>
  v.map((n, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)} ${y(n).toFixed(1)}`).join('');
const years = [0, 10, 20, 30]
  .map(
    (i) =>
      `<text x="${x(i)}" y="${H - 10}" text-anchor="${i === 30 ? 'end' : 'middle'}">${FIRST + i}</text>`,
  )
  .join('');
const taxLine = (lang: Lang) =>
  `<line class="now" x1="${x(SPLIT - 1)}" x2="${x(SPLIT - 1)}" y1="${T}" y2="${H - B}"/><text x="${x(SPLIT - 1)}" y="16" text-anchor="middle">${lang === 'es' ? 'Se aprueba el impuesto' : 'Tax approved'}</text>`;
const grid = (ticks: number[], y: (n: number) => number) =>
  ticks
    .map(
      (v) =>
        `<line class="axis" x1="${L}" x2="${W - R}" y1="${y(v)}" y2="${y(v)}"/><text x="${L - 8}" y="${y(v) + 5}" text-anchor="end">${String(v).replace('-', '−')}</text>`,
    )
    .join('');

export function methodView(lang: Lang, m: Method) {
  const es = lang === 'es';
  const y = (v: number) => H - B - (v / 160) * (H - B - T);
  const base = without[m];
  const w = (W - L - R) / (california.length - 1);
  const hits = california
    .map((v, i) => {
      const tip = es
        ? `${FIRST + i}: California ${num(v, lang)}, comparación ${num(base[i]!, lang)}`
        : `${FIRST + i}: California ${num(v, lang)}, comparison ${num(base[i]!, lang)}`;
      return `<rect class="hit" data-tip="${tip}" x="${(x(i) - w / 2).toFixed(1)}" y="0" width="${w.toFixed(1)}" height="${H}"/>`;
    })
    .join('');
  const e = num(Math.abs(effect[m]), lang, 1);
  return {
    insight: es
      ? `Según este método, el impuesto evitó ${e} cajetillas por persona al año.`
      : `By this method, the tax avoided ${e} packs per person per year.`,
    about: methodText[lang][m][1],
    plot: `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${es ? 'Cajetillas por persona al año en California y en la comparación, de 1970 a 2000' : 'Packs per person per year in California and in the comparison, 1970 to 2000'}">${grid([0, 50, 100, 150], y)}${taxLine(lang)}<path class="line second" d="${path(base, y)}"/><path class="line" d="${path(california, y)}"/>${years}${hits}</svg>`,
  };
}

/** La distancia de California y la de cada estado de comparación. */
export function placeboPlot(lang: Lang) {
  const y = (v: number) => T + ((40 - Math.max(-40, Math.min(40, v))) / 80) * (H - B - T);
  const gap = california.map((v, i) => v - raw.sintetica[i]!);
  const others = Object.values(raw.placebos)
    .map((v) => `<path class="line faint" d="${path(v, y)}"/>`)
    .join('');
  const label =
    lang === 'es'
      ? 'Distancia entre cada estado y su versión sintética; California resaltada'
      : 'Gap between each state and its synthetic version; California highlighted';
  return `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${label}">${grid([-40, -20, 0, 20, 40], y)}${others}${taxLine(lang)}<path class="line main" d="${path(gap, y)}"/>${years}</svg>`;
}

export function policyKpis(lang: Lang) {
  const es = lang === 'es';
  const n = (v: number, d = 1) => num(v, lang, d).replace('-', '−');
  return [
    kpi(
      es ? 'Efecto promedio' : 'Average effect',
      n(r.efecto_promedio_1989_2000),
      es ? 'cajetillas por persona al año' : 'packs per person per year',
    ),
    kpi(
      es ? 'Quitando un estado' : 'Leaving one state out',
      `<span class="word">${n(r.quitando_un_estado[0]!)} ${es ? 'a' : 'to'} ${n(r.quitando_un_estado[1]!)}</span>`,
      es ? 'no depende de ninguno' : 'no single state drives it',
    ),
    kpi(
      es ? 'Impuesto falso en 1980' : 'Fake tax in 1980',
      n(r.placebo_1980),
      es ? 'debería salir cerca de cero' : 'should be close to zero',
    ),
    kpi(
      es ? 'Puesto de California' : 'California’s rank',
      es ? `${r.puesto} de ${r.de}` : `${r.puesto} of ${r.de}`,
      es
        ? `entre cambios más bruscos (p = ${n(r.p_por_permutacion, 2)})`
        : `among the sharpest changes (p = ${n(r.p_por_permutacion, 2)})`,
    ),
  ].join('');
}

const spanish: Record<string, string> = { 'New Hampshire': 'Nuevo Hampshire' };
export const mix = (lang: Lang) =>
  Object.entries(r.pesos).map(([s, w]) => [lang === 'es' ? (spanish[s] ?? s) : s, w] as const);
