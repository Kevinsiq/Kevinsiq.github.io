/**
 * Arma el HTML/SVG de cada parte del tablero de la demo del Lab. Lo usan el build
 * (HTML inicial) y el navegador (al cambiar filtros), así ambos muestran lo mismo.
 */
import {
  HISTORY,
  WEEKS,
  ciclos,
  compact,
  cumplimientoPorBloque,
  hbarsHtml,
  lineChartSvg,
  pctAbs,
  perdidasHtml,
  stackedBarsSvg,
  tableRowsHtml,
  text,
  type Agg,
  type DemoLang,
  type Filter,
  type Lote,
} from './lab-demo';

export interface Panels {
  kpis: string;
  main: string;
  stack: string;
  bt: string;
  rows: string;
  ppto: string;
  bloques: string;
  perdidas: string;
}

const cycleColor = { 1: 'var(--series-1)', 2: 'var(--series-3)', 3: 'var(--series-2)' } as const;

export function renderPanels(lang: DemoLang, lotes: Lote[], f: Filter, a: Agg): Panels {
  const t = text[lang];

  const kpi = (label: string, value: string, extra = '', cls = '') =>
    `<div class="${cls}"><dt class="small muted">${extra}${label}</dt><dd>${value}</dd></div>`;
  const kpis = [
    kpi(t.kpi.next, compact(lang, a.next), '', 'accent'),
    ...ciclos.map((c) =>
      kpi(
        t.kpi.ciclo(c),
        compact(lang, a.nextCiclo[c]),
        `<span class="sq" style="--c:${cycleColor[c]}" aria-hidden="true"></span>`,
      ),
    ),
    kpi(t.kpi.cumplimiento, pctAbs(lang, a.cumplimiento)),
    kpi(t.kpi.alertas, `${a.alertas} / ${a.sel.length}`),
  ].join('');

  const realLine = Array.from({ length: WEEKS }, (_, i) => (i < HISTORY ? a.real[i]! : null));
  const projLine = a.calibrada.map((v, i) => (i >= HISTORY - 1 ? v : null));
  const main = lineChartSvg(lang, {
    label: `${t.chartTitle}. ${t.chartDesc}`,
    weeks: WEEKS,
    series: [
      { key: t.real, values: realLine, color: 'var(--series-1)' },
      { key: t.proj, values: projLine, color: 'var(--series-2)', dash: '6 4' },
      { key: t.ppto, values: a.presupuesto, color: 'var(--muted)', dash: '1 4' },
    ],
    band: a.band,
    bandColor: 'currentColor',
    todayAt: HISTORY - 1,
  });

  const stack = stackedBarsSvg(
    lang,
    `${t.stackTitle}. ${t.stackDesc}`,
    HISTORY,
    ciclos.map((c) => ({
      key: t.cicloLabel(c),
      values: a.porCiclo[c].slice(HISTORY),
      color: cycleColor[c],
    })),
  );

  const btMax = Math.max(a.wapeTeorica, a.wapeCalibrada, 0.01);
  const bt = hbarsHtml(
    [
      {
        label: t.teorica,
        value: a.wapeTeorica,
        text: pctAbs(lang, a.wapeTeorica),
        tip: `${t.teorica}: WAPE ${pctAbs(lang, a.wapeTeorica)}`,
      },
      {
        label: t.calibrada,
        value: a.wapeCalibrada,
        text: pctAbs(lang, a.wapeCalibrada),
        tip: `${t.calibrada}: WAPE ${pctAbs(lang, a.wapeCalibrada)}`,
      },
    ],
    { max: btMax * 1.1 },
  );

  const ppto = lineChartSvg(lang, {
    label: `${t.pptoTitle}. ${t.pptoDesc}`,
    weeks: HISTORY,
    series: [
      { key: t.real, values: a.real, color: 'var(--series-1)' },
      { key: t.ppto, values: a.presupuesto.slice(0, HISTORY), color: 'var(--muted)', dash: '1 4' },
    ],
  });

  const cb = cumplimientoPorBloque(lotes, f);
  const bloques = hbarsHtml(
    cb.map((b) => ({
      label: b.bloque,
      value: b.v,
      text: pctAbs(lang, b.v, 0),
      dim: b.dim,
      tip: `${b.bloque}: ${pctAbs(lang, b.v)} ${lang === 'es' ? 'del presupuesto' : 'of budget'}`,
    })),
    { max: Math.max(1.3, ...cb.map((b) => b.v)), ref: 1 },
  );

  const perdidas = perdidasHtml(lang, lotes, f, [
    'var(--series-1)',
    'var(--series-3)',
    'var(--series-2)',
  ]);

  return {
    kpis,
    main,
    stack,
    bt,
    rows: tableRowsHtml(lang, a.sel),
    ppto,
    bloques,
    perdidas,
  };
}
