/**
 * Demo del Lab: proyección de producción por lote (datos SINTÉTICOS).
 *
 * Modelo genérico, escrito desde cero para el sitio: cada lote produce según una
 * curva que depende de su edad (semanas desde la siembra). La proyección usa la
 * curva teórica; la producción "real" agrega ruido. Semilla fija: el servidor y el
 * navegador generan exactamente los mismos números.
 *
 * Este módulo se usa en el build (HTML inicial) y en el navegador (filtros), por eso
 * las funciones de dibujo devuelven texto SVG/HTML.
 */

export const HISTORY = 26; // semanas con datos "reales"
export const HORIZON = 8; // semanas proyectadas hacia adelante
const WEEKS = HISTORY + HORIZON;

export const sedes = ['norte', 'centro', 'sur'] as const;
export const lineas = ['A', 'B', 'C'] as const;
export type Sede = (typeof sedes)[number];
export type Linea = (typeof lineas)[number];

/** Parámetros de la curva por línea: semanas hasta producir, semanas hasta el pico y pico. */
const curveParams: Record<Linea, { start: number; k: number; peak: number }> = {
  A: { start: 12, k: 8, peak: 100 },
  B: { start: 14, k: 10, peak: 80 },
  C: { start: 10, k: 6, peak: 120 },
};
const sedeFactor: Record<Sede, number> = { norte: 1.1, centro: 1, sur: 0.85 };

/** Unidades por cada mil plantas, según la edad del lote en semanas. */
export function curve(linea: Linea, age: number): number {
  const { start, k, peak } = curveParams[linea];
  const x = age - start;
  if (x <= 0) return 0;
  const r = x / k;
  return peak * r * r * Math.exp(2 * (1 - r));
}

function rng(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export interface Lote {
  id: string;
  sede: Sede;
  linea: Linea;
  /** Semana de siembra (puede ser negativa: antes del inicio de la ventana). */
  siembra: number;
  /** Miles de plantas. */
  plantas: number;
  actual: number[]; // HISTORY valores
  proj: number[]; // WEEKS valores
}

export function generate(seed = 20261208): Lote[] {
  const r = rng(seed);
  const lotes: Lote[] = [];
  // Variación semanal común a cada sede (clima, manejo): no se cancela al sumar lotes.
  const shock = Object.fromEntries(
    sedes.map((s) => [s, Array.from({ length: HISTORY }, () => (r() + r() + r() - 1.5) * 0.16)]),
  ) as Record<Sede, number[]>;
  for (const sede of sedes) {
    for (const linea of lineas) {
      // Siembras escalonadas cada ~8 semanas: siempre hay lotes entrando en producción.
      for (let i = 0; i < 8; i++) {
        const siembra = Math.round(-40 + i * 8 + r() * 4);
        const plantas = Math.round(8 + r() * 12);
        const actual: number[] = [];
        const proj: number[] = [];
        for (let w = 0; w < WEEKS; w++) {
          const base = curve(linea, w - siembra) * plantas * sedeFactor[sede];
          proj.push(base * 1.02);
          if (w < HISTORY) {
            const noise = (r() + r() + r() - 1.5) * 0.25 + shock[sede][w]!;
            actual.push(Math.max(0, base * (1 + noise)));
          }
        }
        lotes.push({
          id: `${sede[0]!.toUpperCase()}-${linea}${i + 1}`,
          sede,
          linea,
          siembra,
          plantas,
          actual,
          proj,
        });
      }
    }
  }
  return lotes;
}

export interface Filter {
  sede: Sede | 'all';
  linea: Linea | 'all';
}

const sum = (a: number[], b: number[]) => a.map((v, i) => v + (b[i] ?? 0));

export function aggregate(lotes: Lote[], f: Filter) {
  const sel = lotes.filter(
    (l) => (f.sede === 'all' || l.sede === f.sede) && (f.linea === 'all' || l.linea === f.linea),
  );
  const actual = sel.reduce((acc, l) => sum(acc, l.actual), Array(HISTORY).fill(0) as number[]);
  const proj = sel.reduce((acc, l) => sum(acc, l.proj), Array(WEEKS).fill(0) as number[]);
  const absErr = actual.reduce((s, v, i) => s + Math.abs(v - proj[i]!), 0);
  const totalActual = actual.reduce((s, v) => s + v, 0);
  const totalProjHist = proj.slice(0, HISTORY).reduce((s, v) => s + v, 0);
  return {
    sel,
    actual,
    proj,
    last4: actual.slice(-4).reduce((s, v) => s + v, 0),
    next: proj.slice(HISTORY).reduce((s, v) => s + v, 0),
    wape: totalActual ? absErr / totalActual : 0,
    bias: totalActual ? (totalProjHist - totalActual) / totalActual : 0,
  };
}

/** Proyección de las próximas semanas de un lote. */
export const loteNext = (l: Lote) => l.proj.slice(HISTORY).reduce((s, v) => s + v, 0);

/** Etapa del lote al final de la ventana histórica. */
export function etapa(l: Lote): 'vegetativo' | 'produccion' | 'declive' {
  const { start, k } = curveParams[l.linea];
  const x = HISTORY - 1 - l.siembra - start;
  if (x <= 0) return 'vegetativo';
  return x > 2.2 * k ? 'declive' : 'produccion';
}

export const ageAt = (l: Lote) => HISTORY - 1 - l.siembra;

// ---------- Textos ----------

export const text = {
  es: {
    sede: 'Sede',
    linea: 'Línea',
    all: 'Todas',
    sedes: { norte: 'Norte', centro: 'Centro', sur: 'Sur' },
    lineaLabel: (l: string) => `Línea ${l}`,
    kpi: {
      last4: 'Producción real, últimas 4 semanas',
      next: `Proyección, próximas ${HORIZON} semanas`,
      wape: 'Error de la proyección (WAPE)',
      bias: 'Sesgo de la proyección',
    },
    chartTitle: 'Producción semanal: real y proyectada',
    chartDesc: `Unidades por semana. Línea continua: real (${HISTORY} semanas). Línea discontinua: proyección (${HISTORY + HORIZON} semanas). La línea vertical marca la semana actual.`,
    real: 'Real',
    proj: 'Proyección',
    today: 'Hoy',
    week: 'S',
    barsTitle: `Proyección de las próximas ${HORIZON} semanas por línea`,
    tableTitle: 'Lotes',
    cols: [
      'Lote',
      'Sede',
      'Línea',
      'Edad (sem.)',
      'Etapa',
      'Plantas (miles)',
      `Proy. ${HORIZON} sem.`,
    ],
    etapas: { vegetativo: 'Vegetativo', produccion: 'En producción', declive: 'Declive' },
    units: 'unidades',
    empty: 'Sin lotes para este filtro.',
  },
  en: {
    sede: 'Site',
    linea: 'Line',
    all: 'All',
    sedes: { norte: 'North', centro: 'Center', sur: 'South' },
    lineaLabel: (l: string) => `Line ${l}`,
    kpi: {
      last4: 'Actual production, last 4 weeks',
      next: `Projection, next ${HORIZON} weeks`,
      wape: 'Projection error (WAPE)',
      bias: 'Projection bias',
    },
    chartTitle: 'Weekly production: actual and projected',
    chartDesc: `Units per week. Solid line: actual (${HISTORY} weeks). Dashed line: projection (${HISTORY + HORIZON} weeks). The vertical line marks the current week.`,
    real: 'Actual',
    proj: 'Projection',
    today: 'Today',
    week: 'W',
    barsTitle: `Projection for the next ${HORIZON} weeks by line`,
    tableTitle: 'Lots',
    cols: ['Lot', 'Site', 'Line', 'Age (wks)', 'Stage', 'Plants (k)', `Proj. ${HORIZON} wks`],
    etapas: { vegetativo: 'Vegetative', produccion: 'Producing', declive: 'Declining' },
    units: 'units',
    empty: 'No lots for this filter.',
  },
} as const;

export type DemoLang = keyof typeof text;

export const fmt = (lang: DemoLang, v: number, digits = 0) =>
  new Intl.NumberFormat(lang === 'es' ? 'es-EC' : 'en-US', {
    maximumFractionDigits: digits,
    minimumFractionDigits: digits,
  }).format(v);
export const pct = (lang: DemoLang, v: number) =>
  `${v > 0 ? '+' : ''}${fmt(lang, v * 100, 1)}${lang === 'es' ? ' %' : '%'}`;

// ---------- Dibujo (texto SVG/HTML, sin dependencias) ----------

const W = 640;
const H = 280;
const pad = { top: 16, right: 16, bottom: 32, left: 52 };
const iw = W - pad.left - pad.right;
const ih = H - pad.top - pad.bottom;

function niceMax(v: number) {
  if (v <= 0) return 1;
  const p = 10 ** Math.floor(Math.log10(v));
  const n = v / p;
  return ([1, 1.2, 1.6, 2, 2.4, 3, 4, 5, 6, 8, 10].find((s) => n <= s) ?? 10) * p;
}

export function lineChartSvg(lang: DemoLang, actual: number[], proj: number[]) {
  const t = text[lang];
  const yMax = niceMax(Math.max(...actual, ...proj, 1));
  const x = (i: number) => pad.left + (i * iw) / (WEEKS - 1);
  const y = (v: number) => pad.top + ih - (v / yMax) * ih;
  const path = (vals: number[]) =>
    vals.map((v, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)},${y(v).toFixed(1)}`).join(' ');
  const ticks = [0, 0.25, 0.5, 0.75, 1].map((f) => f * yMax);
  const xt = Array.from({ length: WEEKS }, (_, i) => i).filter((i) => i % 4 === 0);
  const todayX = x(HISTORY - 1);
  return `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${t.chartTitle}. ${t.chartDesc}">
<g class="grid">${ticks
    .map(
      (v) =>
        `<line x1="${pad.left}" x2="${pad.left + iw}" y1="${y(v)}" y2="${y(v)}"/><text x="${pad.left - 8}" y="${y(v)}" dy="0.32em" text-anchor="end">${fmt(lang, v)}</text>`,
    )
    .join('')}</g>
<g class="xaxis">${xt.map((i) => `<text x="${x(i)}" y="${H - 10}" text-anchor="middle">${t.week}${i + 1}</text>`).join('')}</g>
<line class="today" x1="${todayX}" x2="${todayX}" y1="${pad.top}" y2="${pad.top + ih}"/>
<text class="today-label" x="${todayX + 4}" y="${pad.top + 10}">${t.today}</text>
<path d="${path(proj)}" fill="none" stroke="var(--series-2)" stroke-width="2" stroke-dasharray="6 4" stroke-linejoin="round"/>
<path d="${path(actual)}" fill="none" stroke="var(--series-1)" stroke-width="2" stroke-linejoin="round"/>
<g class="hover" style="display:none"><line class="cross" y1="${pad.top}" y2="${pad.top + ih}"/><circle class="d1" r="4.5" fill="var(--series-1)" stroke="var(--bg)" stroke-width="2"/><circle class="d2" r="4.5" fill="var(--series-2)" stroke="var(--bg)" stroke-width="2"/></g>
<rect class="hit" x="${pad.left}" y="${pad.top}" width="${iw}" height="${ih}" fill="transparent" data-ymax="${yMax}"/>
</svg>`;
}

/** Geometría para el tooltip del cliente. */
export const chartGeom = { W, H, pad, iw, ih, WEEKS };

export function barsHtml(lang: DemoLang, lotes: Lote[], f: Filter) {
  const t = text[lang];
  const rows = lineas.map((l) => {
    const v = lotes
      .filter((x) => x.linea === l && (f.sede === 'all' || x.sede === f.sede))
      .reduce((s, x) => s + loteNext(x), 0);
    return { l, v };
  });
  const max = Math.max(...rows.map((r) => r.v), 1);
  return rows
    .map(
      ({ l, v }) =>
        `<li class="${f.linea !== 'all' && f.linea !== l ? 'dim' : ''}"><span class="bar-label">${t.lineaLabel(l)}</span><span class="bar-track"><span class="bar" style="width:${((v / max) * 100).toFixed(1)}%"></span></span><span class="bar-value num">${fmt(lang, v)}</span></li>`,
    )
    .join('');
}

export function tableRowsHtml(lang: DemoLang, sel: Lote[]) {
  const t = text[lang];
  if (!sel.length) return `<tr><td colspan="7">${t.empty}</td></tr>`;
  return sel
    .map(
      (l) =>
        `<tr><th scope="row">${l.id}</th><td>${t.sedes[l.sede]}</td><td>${l.linea}</td><td class="num">${Math.max(0, ageAt(l))}</td><td>${t.etapas[etapa(l)]}</td><td class="num">${l.plantas}</td><td class="num">${fmt(lang, loteNext(l))}</td></tr>`,
    )
    .join('');
}
