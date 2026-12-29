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
  pctSigned,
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
  insight: string;
  kpis: string;
  main: string;
  stack: string;
  bt: string;
  rows: string;
  bloques: string;
  perdidas: string;
}

const cycleColor = { 1: 'var(--series-1)', 2: 'var(--series-3)', 3: 'var(--series-2)' } as const;

export function renderPanels(lang: DemoLang, lotes: Lote[], f: Filter, a: Agg): Panels {
  const t = text[lang];

  const kpi = (label: string, value: string, sub: string, cls = '') =>
    `<div class="${cls}"><dt>${label}</dt><dd>${value}</dd><dd class="sub">${sub}</dd></div>`;
  const gap = a.pptoNext ? a.next / a.pptoNext - 1 : 0;
  const kpis = [
    kpi(t.kpi.next, compact(lang, a.next), `${pctSigned(lang, gap)} ${t.kpi.nextSub}`, 'accent'),
    kpi(t.kpi.error, pctAbs(lang, a.wapeCalibrada), t.kpi.errorSub(pctAbs(lang, a.wapeTeorica))),
    kpi(t.kpi.cumplimiento, pctAbs(lang, a.cumplimiento), t.kpi.cumplimientoSub),
    kpi(t.kpi.alertas, String(a.alertas), t.kpi.alertasSub(a.sel.length)),
  ].join('');
  const insight = a.sel.length
    ? t.insight(compact(lang, a.next), pctAbs(lang, Math.abs(gap)), gap < 0, a.alertas)
    : t.empty;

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

  const btMax = Math.max(a.wapeIngenua, a.wapeTeorica, a.wapeCalibrada, 0.01);
  const bt = hbarsHtml(
    [
      {
        label: t.ingenua,
        value: a.wapeIngenua,
        text: pctAbs(lang, a.wapeIngenua),
        tip: `${t.ingenua}: WAPE ${pctAbs(lang, a.wapeIngenua)}`,
      },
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
    insight,
    kpis,
    main,
    stack,
    bt,
    rows: tableRowsHtml(lang, a.sel),
    bloques,
    perdidas,
  };
}
